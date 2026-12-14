<script setup lang="ts">
import { computed } from 'vue'
import type { DocumentModel } from '@core/model/types'
import { KNOWN_ENCODINGS, KNOWN_PLUGINS, THRESHOLD_OPTIONS, formatThresholds, parsePlugins, parseThresholds, setDefaultOption, type ThresholdOption } from '@core/edit/default-options'
import { useProject } from '../stores/project'

const props = defineProps<{ doc: DocumentModel; path: string }>()
const store = useProject()

const options = computed(() => props.doc.defaultOptions ?? {})
const set = (key: string, value: string | undefined) =>
  store.edit<DocumentModel>(props.path, (d) => setDefaultOption(d, key, value), `/defaultOptions/${key}`)

const LEVELS = ['Avertissement', 'Erreur']
const levelsOf = (o: ThresholdOption) => parseThresholds(options.value[o.key], o.columns.length)
function setCell(o: ThresholdOption, level: number, col: number, v: string) {
  const levels = levelsOf(o)
  if (!levels) return
  const next: [string[], string[]] = [[...levels[0]], [...levels[1]]]
  next[level]![col] = v.trim()
  set(o.key, formatThresholds(next))
}
const toggle = (o: ThresholdOption, on: boolean | null) => set(o.key, on ? formatThresholds(o.defaults) : undefined)

const plugins = computed(() => parsePlugins(options.value.plugins))
const setPlugins = (v: string[]) => set('plugins', v.map((p) => p.trim()).filter((p) => p !== '').join(','))
const isOn = (key: string) => options.value[key] === 'true'
const DGPR_NUMBERS = [
  { key: 'dgpr-tolerance', label: 'Tolérance (dgpr-tolerance)', hint: 'Dans l\'unité du système de coordonnées des données (ex. 10 pour 10 m en EPSG:2154).' },
  { key: 'dgpr-simplify', label: 'Simplification (dgpr-simplify)', hint: 'Distance de simplification avant comparaison, même unité. Vide : pas de simplification.' },
]
const DGPR_SKIPS = [
  { key: 'dgpr-skip-inclusion', label: 'Ne pas contrôler l\'inclusion entre scénarios (dgpr-skip-inclusion)' },
  { key: 'dgpr-skip-graph-topology', label: 'Ne pas contrôler la topologie des ISO_HT et ISO_DEB (dgpr-skip-graph-topology)' },
]
const numberRule = (v: string) => v === '' || v === undefined || /^[0-9]{1,4}(\.[0-9]{1,10})?$/.test(v.trim()) || 'Nombre de 0 à 9999, sans exposant'
const pluginProblem = (v: string) => (/^none$/i.test(v.trim()) ? 'NONE est réservé à la ligne de commande : pour ne rien déclarer, retirez la valeur.' : true)
</script>

<template>
  <section class="default-options" data-testid="default-options">
    <p class="text-body-2 mb-3">
      Valeurs appliquées quand l'option n'est pas donnée en ligne de commande (validator ≥ 4.7.5). Une option
      de la ligne de commande l'emporte toujours.
    </p>

    <div v-for="o in THRESHOLD_OPTIONS" :key="o.key" class="option mb-4" :data-testid="`option-${o.key}`">
      <v-switch :label="`${o.title} (${o.key})`" :model-value="o.key in options" color="primary" density="compact" hide-details
        :disabled="store.readOnly" :data-testid="`option-${o.key}-switch`" @update:model-value="(on: boolean | null) => toggle(o, on)" />
      <template v-if="o.key in options">
        <div v-if="levelsOf(o)" class="grid" :style="{ gridTemplateColumns: `8rem repeat(${o.columns.length}, minmax(6rem, 1fr))` }">
          <span />
          <span v-for="c in o.columns" :key="c" class="col-title">{{ c }}</span>
          <template v-for="(label, l) in LEVELS" :key="label">
            <span class="level">{{ label }}</span>
            <v-text-field v-for="(c, i) in o.columns" :key="c" :model-value="levelsOf(o)![l]![i]" :aria-label="`${o.title} : ${label}, ${c}`"
              density="compact" variant="outlined" hide-details inputmode="decimal" :readonly="store.readOnly"
              :data-testid="`${o.key}-${l}-${i}`" @update:model-value="(v: string) => setCell(o, l, i, v)" />
          </template>
        </div>
        <!-- Valeur qui ne suit pas la forme attendue : saisie libre, le schéma signale l'écart. -->
        <v-text-field v-else :label="o.key" :model-value="options[o.key]" density="compact" variant="outlined" class="mono"
          hint="Forme attendue : [[avertissement…], [erreur…]]" persistent-hint :readonly="store.readOnly"
          @update:model-value="(v: string) => set(o.key, v)" />
        <p class="text-caption">-1 désactive un seuil.</p>
      </template>
    </div>

    <div class="option" data-testid="option-plugins">
      <v-combobox label="Plugins par défaut (plugins)" :items="KNOWN_PLUGINS" :model-value="plugins" multiple chips closable-chips clearable
        density="compact" variant="outlined" :readonly="store.readOnly" :rules="[(v: string[]) => v.every((p) => pluginProblem(p) === true) || pluginProblem(v.find((p) => pluginProblem(p) !== true)!)]"
        hint="Appliqués si --plugins n'est pas donné ; --plugins les remplace. À partir d'une version du validator qui les lit : un jar plus ancien ignore la valeur."
        persistent-hint data-testid="option-plugins-field" @update:model-value="setPlugins" />
    </div>

    <div class="option mt-4" data-testid="option-encoding">
      <v-combobox label="Encodage des données (encoding)" :items="KNOWN_ENCODINGS" :model-value="options.encoding ?? null" clearable
        density="compact" variant="outlined" :readonly="store.readOnly" hint="Remplacé par l'encodage de la fiche de métadonnées si elle en déclare un."
        persistent-hint data-testid="option-encoding-field" @update:model-value="(v: string | null) => set('encoding', v?.trim() || undefined)" />
    </div>

    <div class="option mt-4" data-testid="option-string-all">
      <v-combobox label="Correction des chaînes (string-all)" :items="KNOWN_ENCODINGS" :model-value="options['string-all'] ?? null" clearable
        density="compact" variant="outlined" :readonly="store.readOnly"
        hint="Corrige le double encodage UTF-8 et remplace les caractères absents du jeu de caractères. Toute option --string-* de la ligne de commande la remplace."
        persistent-hint data-testid="option-string-all-field" @update:model-value="(v: string | null) => set('string-all', v?.trim() || undefined)" />
    </div>

    <div class="option mt-4" data-testid="option-dgpr">
      <h4 class="text-subtitle-2 mb-2">Plugin DGPR</h4>
      <div class="d-flex flex-wrap ga-4">
        <v-text-field v-for="n in DGPR_NUMBERS" :key="n.key" :label="n.label" :model-value="options[n.key]" density="compact" variant="outlined" class="field"
          inputmode="decimal" clearable :hint="n.hint" persistent-hint :rules="[numberRule]" :readonly="store.readOnly" :data-testid="`option-${n.key}`"
          @update:model-value="(v: string | null) => set(n.key, v?.trim() || undefined)" />
      </div>
      <v-switch v-for="s in DGPR_SKIPS" :key="s.key" :label="s.label" :model-value="isOn(s.key)" color="primary" density="compact" hide-details
        :disabled="store.readOnly" :data-testid="`option-${s.key}`" @update:model-value="(on: boolean | null) => set(s.key, on ? 'true' : undefined)" />
    </div>
  </section>
</template>

<style scoped>
.grid {
  display: grid;
  gap: 8px 12px;
  align-items: center;
  margin: 8px 0 4px;
}
.col-title {
  font-size: 0.8rem;
  font-weight: 600;
}
.level {
  font-weight: 600;
}
.field {
  min-width: 0;
  flex: 1 1 16rem;
}
.mono :deep(input) {
  font-family: monospace;
}
</style>
