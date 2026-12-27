<script lang="ts">
import type { Inputs } from '@/lib/solar/model';
import {
  type PolicyPlan,
  type PolicyProfile,
  policyChecked,
  policyExportLimit,
  policyReservation,
  policySource,
  type PolicySettings as Settings,
  smallRoofLimit,
} from '@/lib/solar/policy';
import NumberField from './NumberField.svelte';

let {
  settings = $bindable(),
  input = $bindable(),
  system,
  plan,
}: {
  settings: Settings;
  input: Inputs;
  /** The same inputs with the module power of both roof surfaces, which sets the rules. */
  system: Inputs;
  plan: PolicyPlan;
} = $props();
const ct = (n: number) => (n * 100).toLocaleString('de-DE', { maximumFractionDigits: 2 });
const small = $derived(system.kwp < smallRoofLimit);
const before = (date: string) =>
  new Date(Date.parse(date) - 86400000).toLocaleDateString('de-DE', { timeZone: 'UTC' });
</script>

<label for="policy-profile">Regel- und Erlösszenario</label>
<select
  id="policy-profile"
  value={settings.profile}
  onchange={(event) => {
    settings.profile = event.currentTarget.value as PolicyProfile;
    if (settings.profile !== 'manual') input.tariff = 0;
  }}
>
  <option value="eeg2027">Geltendes Recht (ab 2027: EEG 2027)</option>
  <option value="current">Bisheriges EEG, ab 2027 fortgeschrieben</option>
  <option value="zero">Nullerlös: keine Einnahmen aus Einspeisung</option>
  <option value="manual">Eigener fester Vergütungssatz</option>
</select>
<p class="tariff-line"><strong>{plan.name}</strong></p>
{#if plan.effective === 'eeg2027'}
  <p class="field-hint">
    {#if plan.market}Direktvermarktung im Modell ab {plan.marketStart}, sobald die Technik betriebsbereit
      ist: Marktpreis plus Marktprämie bis {before(plan.supportEnd)}. Markterlöse und Entgelte sind
      veränderbare Annahmen.{:else if small}Feste Einspeisevergütung von {ct(plan.rate)} ct/kWh bis
      {before(plan.supportEnd)}. Der Satz gilt für Dachanlagen unter 20 kW und sinkt für spätere
      Inbetriebnahmen ab August 2027 halbjährlich.{:else}Ab 20 kW gibt es keine feste Vergütung. Der
      Netzbetreiber zahlt den Jahresmarktwert abzüglich Vermarktungskosten, im Modell anfangs {ct(
        plan.rate,
      )} ct/kWh, bis {before(plan.supportEnd)}. Der Marktwert ist eine veränderbare Annahme.{/if}
  </p>
  <p class="field-hint">{policyReservation}</p>
{:else if plan.effective === 'current'}
  <p class="field-hint">
    {ct(plan.rate)} ct/kWh bis {before(plan.supportEnd)}. {plan.published
      ? 'Veröffentlichte Sätze für Inbetriebnahmen 01.08.–31.12.2026; spätere Reformen setzen diese Modell-Bestandsanlage nicht auf null.'
      : 'Nur ein Vergleich: Für Inbetriebnahmen ab 2027 gilt das EEG 2027, nicht dieser fortgeschriebene Satz.'}
  </p>
{:else if plan.effective === 'zero'}<p class="field-hint">
    Bewusstes Vergleichsszenario ohne Einspeiseerlös. Für Neuanlagen ab 2027 gelten hier dieselben
    technischen Regeln wie im EEG 2027, damit sich der Erlöseinfluss vergleichen lässt.
  </p>
{:else}<NumberField
    label="Eigener Einspeisetarif"
    bind:value={input.tariff}
    unit="€/kWh"
    max={0.3}
    step={0.0001}
    hint="Fester Modellwert bis Ende des 20. Kalenderjahres nach Inbetriebnahme, keine Rechtsprognose."
  />{/if}
<p class="field-hint">
  Exportlimit im ersten Betriebsjahr: <strong>{policyExportLimit(plan, system, 1)} %</strong>. {#if !plan.technologyNeeded}Smart
    Meter und Steuertechnik sind erst über 2 kW Pflicht, im bisherigen EEG über 7 kW. Hier rechnet das
    Modell ohne sie, das Limit bleibt deshalb dauerhaft.{:else if !plan.law2027}Im
    bisherigen EEG 60 % bis zur hier angenommenen betriebsbereiten Mess-/Steuertechnik, danach 100 %.{:else if small}Im
    EEG 2027 unter 20 kW 50 % der Modulleistung, bis Smart Meter und Steuertechnik betriebsbereit sind,
    danach ohne Grenze.{:else}Im EEG 2027 ab 20 kW dauerhaft 50 % der Modulleistung, auch mit Smart
    Meter und Steuertechnik.{/if}
  Das ist kein pauschaler Jahresertragsabschlag.
</p>
{#if !settings.automaticLimit}<p class="field-hint">
    Eigenes Exportlimit als Sensitivität gewählt; es kann vom Regelprofil abweichen und ist keine
    Bestätigung der Anschlusszulässigkeit.
  </p>{/if}
<details>
  <summary>Genauer: Erlösphasen, Marktpreise und Technikbudgets</summary>
  {#if plan.effective === 'eeg2027'}
    <label for="direct-mode">Verkauf des eingespeisten Stroms</label>
    <select id="direct-mode" bind:value={settings.directMode}>
      <option value="never">
        {small ? 'Feste Einspeisevergütung vom Netzbetreiber' : 'Marktwert über den Netzbetreiber'}
      </option>
      <option value="immediate">Direktvermarktung mit Marktprämie</option>
    </select>
    {#if plan.market || !small}<NumberField
        label="Angenommener Solar-Jahresmarktwert"
        bind:value={settings.solarMarketValue}
        unit="€/kWh"
        max={0.3}
        step={0.005}
        hint="Durchschnittlicher Börsenwert von Solarstrom in einem Jahr. Grundlage der Marktprämie und der Zahlung des Netzbetreibers ab 20 kW (dort höchstens 10 ct/kWh). 2025 waren es 4,5 ct."
      />{/if}
    {#if !small}<NumberField
        label="Abzug des Netzbetreibers für die Vermarktung"
        bind:value={settings.passThroughFee}
        unit="€/kWh"
        max={0.1}
        step={0.001}
        hint="Wird jährlich veröffentlicht, für 2025 0,715 ct/kWh; mit Smart Meter die Hälfte. Der Wert für künftige Jahre ist eine Annahme."
      />{/if}
    {#if plan.market}<NumberField
        label="Angenommener Marktpreis in vergüteten Zeiten"
        bind:value={settings.marketPrice}
        unit="€/kWh"
        max={0.3}
        step={0.005}
        hint="Beispiel 0,04 = 4 ct/kWh. Kein garantierter Marktpreis; für unbezahlte Zeiten wird 0 angesetzt."
      />
      <NumberField
        label="Variables Direktvermarktungsentgelt"
        bind:value={settings.marketingFee}
        unit="€/kWh"
        max={0.1}
        step={0.001}
        hint="Wird für jede vermarktete kWh abgezogen, auch in unbezahlten Zeiten."
      />
      <NumberField
        label="Fixkosten Direktvermarktung"
        bind:value={settings.marketingCost}
        unit="€/Jahr"
        max={2000}
        hint="Eigenes Budget nur ab Beginn der Direktvermarktung. Kein Lieferantenangebot."
      />{/if}
  {/if}
  <NumberField
    label="Mess-/Steuertechnik betriebsbereit ab Betriebsjahr"
    bind:value={settings.technologyYear}
    unit="Jahr"
    min={1}
    max={26}
    hint="1 = ab Inbetriebnahme, 26 = außerhalb der maximal 25 Jahre. Messsystem, Steuerung und erfolgreiche Inbetriebnahme werden hier gemeinsam angenommen."
  />
  <p class="field-hint">
    {plan.technologyNeeded
      ? 'Zusatzbudgets werden berücksichtigt: im EEG 2027 über 2 kW und für Direktvermarktung, im bisherigen EEG über 7 kW.'
      : 'Für diesen Fall sind hier keine zusätzlichen Pflicht-Technikbudgets angesetzt.'} Alle folgenden
    Preise sind eigene Schätzungen. Bereits vorhandene oder im Angebot enthaltene Leistungen auf 0 setzen;
    Zählerschrankkosten sind separat.
  </p>
  <NumberField
    label="Zusätzliche Mess-/Steuertechnik einmalig"
    bind:value={settings.technologyCost}
    unit="€"
    max={5000}
    hint="Budget im angenommenen Einbaujahr; bei Einbau im ersten Jahr Teil der Investition und Finanzierung."
  />
  <NumberField
    label="Zusätzlicher Messstellenbetrieb"
    bind:value={settings.meterAnnual}
    unit="€/Jahr"
    max={1000}
  />
  <NumberField
    label="Zusätzlicher Steuerungsbetrieb"
    bind:value={settings.controlAnnual}
    unit="€/Jahr"
    max={1000}
  />
  <label class="check">
    <input
      type="checkbox"
      bind:checked={settings.automaticLimit}
      onchange={(event) => {
        if (event.currentTarget.checked) input.exportLimit = 60;
      }}
    />
     Exportlimit aus dem Regelszenario übernehmen
  </label>
  <NumberField
    label="Unvergüteter Export als Sensitivität"
    bind:value={input.negativeShare}
    unit="%"
    max={100}
    hint="Kein gesetzlicher Pauschalabzug. Anteil unbezahlter Einspeisung: bei Zahlung durch den Netzbetreiber im Modell ab Kalenderjahr nach Technik-Einbau, bei Direktvermarktung ab Start. Unter 2 kW ist keine BNetzA-Auslösefestlegung modelliert."
  />
  <p class="field-hint">
    Die Erlösphasen werden kalendarisch über Monatsmittel gerechnet. Innerhalb eines Monats wird
    gleichmäßig verteilt. Keine Viertelstundenabrechnung, keine automatische Förderverlängerung nach
    § 51a. MiSpeL-Netzladen, dynamische Speichervermarktung und bidirektionales Laden sind nicht
    modelliert.
  </p>
  <p class="field-hint">
    Prüfstand {policyChecked}: <a href={policySource}>EEG 2027, BGBl. 2026 I Nr. 426</a> vom
    23.12.2026, in Kraft ab 01.01.2027.
    <a href="/de/about/">Quellen und Modellgrenzen</a>
  </p>
</details>
