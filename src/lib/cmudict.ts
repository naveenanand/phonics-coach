/**
 * Ground-truth ARPAbet phonemes (stress digits preserved) for a real English word,
 * or null if it's not in the 134k-word CMU Pronouncing Dictionary (proper nouns,
 * invented words, etc. fall back to the rule-based guesser).
 *
 * Lazy-loaded: the dictionary is a large dataset, so it's only fetched the first time a
 * lookup is actually needed rather than bundled into the initial page load.
 */

let dictionaryPromise: Promise<Record<string, string>> | null = null

function loadDictionary(): Promise<Record<string, string>> {
  if (!dictionaryPromise) {
    dictionaryPromise = import('cmu-pronouncing-dictionary').then((mod) => mod.dictionary)
  }
  return dictionaryPromise
}

export async function lookupPhonemes(word: string): Promise<string[] | null> {
  let dictionary: Record<string, string>
  try {
    dictionary = await loadDictionary()
  } catch {
    // Network hiccup fetching the dictionary chunk - fall back to the rule-based guesser
    // rather than breaking the lookup entirely. Reset so a later call can retry the fetch.
    dictionaryPromise = null
    return null
  }
  const entry = dictionary[word.toLowerCase()]
  if (!entry) return null
  return entry.split(' ')
}
