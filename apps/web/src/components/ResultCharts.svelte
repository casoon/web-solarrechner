<script lang="ts">
import { energyFlow } from '@/lib/solar/energy-display';
import { currency, number, percent, rate, signedCurrency } from '@/lib/solar/format';
import type { calculate, Inputs } from '@/lib/solar/model';
import {
  balanceSpec,
  billBreakdown,
  billSpec,
  breakEvenRows,
  carRows,
  carSeasonShares,
  carSolarShare,
  coverSpec,
  dayMonths,
  daySpec,
  financeRows,
  monthlyBurden,
  monthlyRows,
  monthlySpec,
  priceScenarios,
  scenarioSpec,
} from '@/lib/solar/result-display';
import SolarChart from './SolarChart.svelte';
import SolarTable from './SolarTable.svelte';

interface Props {
  result: ReturnType<typeof calculate>;
  /** Inputs of the shown calculation, after the debounce. */
  applied: Inputs;
  /** Whether the shown case is the one with storage. */
  withBattery: boolean;
}
let { result, applied, withBattery }: Props = $props();

const current = $derived(withBattery ? result.with : result.without);
const energy = $derived(current.energy);
const carSeasons = $derived(carSeasonShares(energy));
const storageResidual = $derived(result.with.cashflows.at(-1)?.residual ?? 0);
const bill = $derived(billBreakdown(current, applied, withBattery));
let dayMonth = $state<number>(5);
const scenarios = $derived(priceScenarios(current.cashflows, applied));
const breakEvens = $derived(breakEvenRows(current.cashflows, applied));
const burden = $derived(applied.loanPercent > 0 ? monthlyBurden(current, applied) : []);
</script>

<section class="chart-section">
  <div class="section-heading">
    <h2>Wohin dein Strom fließt</h2>
    <span>Chartlet · Sankey · kWh im ersten Jahr</span>
  </div>
  <SolarChart id="flow" spec={energyFlow(energy)} scrollable />
  <div class="energy-totals flow-totals">
    <span>
      Direkt genutzt <strong>{number(energy.direct)} kWh</strong>
    </span>
    <span>
      Aus dem Speicher <strong>{number(energy.battery)} kWh</strong>
    </span>
    <span>
      Aus dem Netz <strong>{number(energy.grid)} kWh</strong>
    </span>
  </div>
  <p class="field-hint">
    Links die Quellen, in der Mitte die Stromwege, rechts die Ziele. Gelb: Solarstrom, Grün:
    Speicherabgabe, Blau: Netzbezug; Zielbalken sind neutral. Bandbreite = Strommenge im ersten
    Jahr. Werte sind gerundet; kleine Summenabweichungen sind möglich.
  </p>
  <p class="field-hint">
    Die Speicherladung beträgt {number(energy.charge)} kWh im Jahr, nicht seine Kapazität. Änderungen
    des Ladezustands am Jahresrand werden bei Bedarf separat gezeigt. Der Bedarf von
    {number(energy.load + energy.standby)} kWh umfasst Haushalt und gewählte Großverbraucher sowie
    {number(energy.standby)} kWh Speicher-Standby. Speicherverluste ({number(energy.losses)} kWh) sind
    separat ausgewiesen. „Solarpotenzial“ enthält auch den durch Wechselrichter- oder Einspeiselimit
    nicht genutzten Anteil.
  </p>
</section>

<section class="chart-section">
  <div class="section-heading">
    <h2>Deine Stromkosten mit und ohne Anlage</h2>
    <span>Chartlet · Wasserfall · Euro im ersten Betriebsjahr</span>
  </div>
  <p class="bill-summary">
    Ohne Anlage zahlst du <strong>{currency(bill.without)}</strong>
    für Strom im Jahr, mit Anlage
    <strong>{currency(bill.with)}</strong>{bill.with < bill.without
      ? `, also ${currency(bill.without - bill.with)} weniger`
      : ''}.
  </p>
  <SolarChart id="bill" spec={billSpec(bill, applied.price, applied.basePrice)} />
  <p class="field-hint">
    Grün senkt deine Kosten, Rot erhöht sie. Links steht, was du ohne Anlage für Strom zahlst,
    rechts, was mit Anlage übrig bleibt: Netzstrom, Grundpreis und der laufende Betrieb der Anlage,
    abzüglich Einspeiseerlös. Der Grundpreis von {currency(applied.basePrice)} im Jahr fällt in beiden
    Fällen an; er macht die Rechnung vollständig, ändert aber nicht, was die Anlage spart. Ein negativer
    Endwert bedeutet einen Überschuss.
  </p>
  <p class="field-hint">
    <strong>Erstes Betriebsjahr</strong>
     heißt: die ersten zwölf Monate ab Inbetriebnahme, nicht das Kalenderjahr. Es ist ein volles Jahr
    mit Sommer und Winter, bevor Alterung, Preisänderungen und spätere Erlösphasen wirken. Wie es danach
    weitergeht, zeigt „Der Weg zur Amortisation“. Nicht enthalten sind Anschaffung, Kredit und
    Ersatzgeräte.
  </p>
</section>

<section class="chart-section">
  <div class="section-heading">
    <h2>Ein typischer Tag</h2>
    <span>Chartlet · kW, Mittel je Stunde</span>
  </div>
  <div class="segmented day-toggle" role="group" aria-label="Monat für den typischen Tag">
    {#each dayMonths as m}
      <button
        type="button"
        class:active={dayMonth === m.index}
        aria-pressed={dayMonth === m.index}
        onclick={() => (dayMonth = m.index)}
      >
        {m.label}
      </button>
    {/each}
  </div>
  <SolarChart id="day" spec={daySpec(energy, dayMonth)} />
  <p class="field-hint">
    Mittelwert aller Tage des gewählten Monats, kein konkreter Tagesverlauf. Solarpotenzial liegt
    vor Leistungsbegrenzung; der Bedarf enthält Speicher-Standby. „Aus dem Speicher“ zeigt die
    Entladeleistung, nicht den Ladezustand; einzelne Tage können deutlich abweichen.
  </p>
</section>

<section class="chart-section">
  <div class="section-heading">
    <h2>Woher dein Strom kommt</h2>
    <span>Chartlet · kWh pro Monat</span>
  </div>
  <SolarChart id="energy" spec={monthlySpec(energy)} />
  <p class="field-hint">
    Die Säulen zeigen die Versorgung des Bedarfs inklusive Speicher-Standby, nicht den gesamten
    Solarertrag. Die Monatssummen entstehen nach dem stündlichen Abgleich; Winterdefizite werden
    nicht durch Sommerüberschüsse ausgeglichen.
  </p>
</section>

<section class="chart-section">
  <div class="section-heading">
    <h2>Wann die Sonne deinen Bedarf deckt</h2>
    <span>Chartlet · Heatmap · % gedeckt</span>
  </div>
  <SolarChart id="cover" spec={coverSpec(energy)} />
  <p class="field-hint">
    Je dunkler, desto größer ist der Anteil aus Solarstrom und Speicher am Bedarf inklusive Standby.
    Es sind Mittelwerte je Monat und Tageszeit, keine Zusage für einen bestimmten Tag.
  </p>
</section>

<section class="chart-section">
  <div class="section-heading">
    <h2>Der Weg zur Amortisation</h2>
    <span>Chartlet · Euro</span>
  </div>
  <SolarChart id="balance" spec={balanceSpec(result)} />
  <p class="field-hint">
    Projekt-Cashflow ohne Kreditraten und Zinsen, mit {applied.priceChange === 0
      ? 'gleichbleibendem Strompreis'
      : `einer Strompreisänderung von ${percent(applied.priceChange)} pro Jahr`}, sonst ohne
    Inflationsannahme und ohne Restwert der Anlage{storageResidual > 0
      ? `; der zuletzt gekaufte Ersatzspeicher zählt im letzten Jahr mit ${currency(storageResidual)} Restwert`
      : ''}. Ersatzinvestitionen verursachen sichtbare Rückgänge. Erlöse
    folgen den kalendarischen Phasen aus Schritt 4; Markterlöse können nach einer Förderphase
    weiterlaufen. Eine Förderverlängerung wegen negativer Preise ist nicht automatisch eingerechnet.
  </p>
</section>

<section class="chart-section">
  <div class="section-heading">
    <h2>Was, wenn sich der Strompreis ändert?</h2>
    <span>Chartlet · {withBattery ? 'mit' : 'ohne'} Speicher</span>
  </div>
  <SolarChart id="price" spec={scenarioSpec(current.cashflows, scenarios)} />
  <ul class="scenario-list">
    {#each scenarios as s}
      <li class:current={s.change === applied.priceChange}>
        <span>{s.label}</span>
        <strong>
          {s.payback ? `positiv ab Jahr ${s.payback}` : `nicht in ${applied.years} Jahren`}
          · Kapitalwert {signedCurrency(s.npv)}
        </strong>
      </li>
    {/each}
  </ul>
  <h3>Ab wann rechnet es sich?</h3>
  <ul class="scenario-list" data-testid="break-even">
    {#each breakEvens as row}
      <li>
        <span>{row.label}</span>
        <strong>
          {row.price} heute (bei {percent(applied.priceChange)} pro Jahr) oder {row.change} (bei {number(
            applied.price * 100,
            1,
          )} ct/kWh)
        </strong>
      </li>
    {/each}
  </ul>
  <p class="field-hint">
    Der Strompreis, ab dem die Anlage unter deinen übrigen Annahmen die Schwelle erreicht. Das sagt
    nichts darüber, wie wahrscheinlich dieser Preis ist; Studien zur künftigen Strompreisentwicklung
    sind uneinig.
  </p>
  <p class="field-hint">
    Gleiche Anlage, gleiche Energiebilanz: Nur der Wert des selbst genutzten Stroms ändert sich. Die
    gewählten Einspeisephasen, Marktpreisannahmen und Vermarktungskosten bleiben gleich. Die
    hervorgehobene Zeile ist deine Annahme aus Schritt 4.
  </p>
</section>

{#if applied.loanPercent > 0}
  <section class="comparison">
    <h2>Deine Finanzierung</h2>
    <div class="comparison-line">
      <span>Monatliche Kreditrate</span>
      <strong>{currency(current.rate)}</strong>
    </div>
    <p>
      {currency(current.principal)} Darlehen über {applied.loanYears} Jahre. Jahresvorteil im ersten
      Jahr nach zwölf Raten:
      <strong>{currency(current.benefit - current.rate * 12)}</strong>.
    </p>
    <p>
      Kumulierter Eigenkapitalsaldo nach {applied.years} Jahren, nach Abzug verbleibender Restschuld:
      {currency(current.equityBalance)}. Restschuld: {currency(current.debt)}.
    </p>
    <h3>Deine monatliche Belastung Jahr für Jahr</h3>
    <div class="table-scroll" role="region" aria-label="Monatliche Belastung, Tabelle" tabindex="0">
      <table class="storage-table" data-testid="burden-table">
        <thead>
          <tr>
            <th scope="col">Jahr</th>
            <th scope="col">Strom ohne Anlage</th>
            <th scope="col">Strom und Betrieb mit Anlage</th>
            <th scope="col">Kreditrate</th>
            <th scope="col">Mit Anlage und Kredit</th>
            <th scope="col">Unterschied</th>
          </tr>
        </thead>
        <tbody>
          {#each burden as row}<tr>
              <th scope="row">{row.year}</th>
              <td>{currency(row.without)}</td>
              <td>{currency(row.power)}</td>
              <td>{currency(row.rate)}</td>
              <td>{currency(row.total)}</td>
              <td>{signedCurrency(row.difference)}</td>
            </tr>{/each}
        </tbody>
      </table>
    </div>
    <p class="field-hint">
      Euro im Monat, Jahr für Jahr mit {percent(applied.priceChange)} Strompreisänderung pro Jahr und
      dem Grundpreis von {currency(applied.basePrice)} im Jahr. Strom und Betrieb mit Anlage: Netzstrom,
      Grundpreis und laufende Kosten abzüglich Einspeiseerlös; in Jahren mit Ersatzgeräten steigt der
      Wert, im letzten Jahr zählt ein Restwert mit. Unterschied: Plus heißt, du zahlst mit Anlage und
      Kredit weniger als ohne Anlage.{#if current.ownFunds > 0}
        <strong data-testid="burden-own-funds">
          Zusätzlich zahlst du zu Beginn {currency(current.ownFunds)} aus eigener Tasche; die Tabelle
          zeigt nur die laufenden Beträge.
        </strong>
        Ob sich die ganze Investition lohnt, zeigen Kapitalwert ({signedCurrency(current.npv)}) und
        Verzinsung ({rate(current.irr)}), nicht die Monatsbeträge.{/if}
    </p>
  </section>
{/if}

<section class="table-section">
  <div class="section-heading">
    <h2>Die zwölf Monate im Detail</h2>
    <span>Open Grid · gerundete kWh</span>
  </div>
  <SolarTable label="Monatliche Energiebilanz" rows={monthlyRows(energy)} />
  <p class="field-hint">
    PV_kWh zeigt das Potenzial vor Begrenzung; die Bedarfsspalte enthält Standby. Speicherverluste:
    {number(energy.losses)} kWh, Standby: {number(energy.standby)} kWh, Abregelung:
    {number(energy.curtailed)} kWh, davon {number(energy.clipped)} kWh über der
    Wechselrichterleistung. Ladezustand am Jahresrand: {number(energy.startSoc, 2)} →
    {number(energy.endSoc, 2)} kWh.
  </p>
  {#if applied.cars > 0 && energy.car.pv + energy.car.battery + energy.car.grid > 0}
    <h3>Laden des Autos zu Hause</h3>
    <SolarTable label="Laden des Autos nach Quelle, Monatswerte" rows={carRows(energy)} />
    <p class="field-hint" data-testid="car-share">
      Im ersten Jahr kommen <strong>{number(carSolarShare(energy))} %</strong> der Heimladung aus
      Sonnenstrom: {number(energy.car.pv)} kWh direkt{energy.car.battery > 0
        ? `, ${number(energy.car.battery)} kWh über den Speicher`
        : ''}, {number(energy.car.grid)} kWh aus dem Netz. Das Haus hat immer Vorrang, dann lädt das
      Auto, dann der Speicher. {applied.storageChargesCar
        ? ''
        : 'Der Speicher gibt nichts ins Auto ab. '}Von Dezember bis Februar deckt die Sonne {number(
        carSeasons.winter,
      )} %, von Juni bis August {number(carSeasons.summer)} %.
    </p>
  {/if}
  {#if energy.unmetCar > 1}
    <p class="error">
      {number(energy.unmetCar)} kWh gewünschtes Heimladen passen nicht in das Ladefenster. Diese Energie
      wird als zusätzliche externe Ladung behandelt und ist nicht im Netzbezug des Hauses enthalten.
    </p>
  {/if}
</section>

<details class="annual-table">
  <summary>Jährliche Zahlungsströme ansehen</summary>
  <SolarTable label="Projekt- und Eigenkapitalcashflows" rows={financeRows(current.cashflows)} />
  <p>
    Kapitalwert der Anlage bei {number(applied.discount, 1)} %: {currency(current.npv)}. Tilgung
    verändert die Liquidität, nicht den technischen Ertrag.
  </p>
</details>
