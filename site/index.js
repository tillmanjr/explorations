// Search box and tag chips: a card shows when it matches every search word and every selected tag.
const q = document.getElementById('q')
const cards = [...document.querySelectorAll('.card')]
const chips = [...document.querySelectorAll('.chip')]
const count = document.getElementById('count')
const none = document.getElementById('none')

function apply() {
  const words = q.value.toLowerCase().split(/\s+/).filter(Boolean)
  const tags = chips.filter((c) => c.getAttribute('aria-pressed') === 'true').map((c) => c.dataset.tag)
  let shown = 0
  for (const card of cards) {
    const own = card.dataset.tags ? card.dataset.tags.split('|') : []
    const match = words.every((w) => card.dataset.search.includes(w)) && tags.every((t) => own.includes(t))
    card.hidden = !match
    if (match) shown++
  }
  count.textContent = shown === cards.length ? `${cards.length} exploration${cards.length === 1 ? '' : 's'}` : `${shown} of ${cards.length}`
  none.hidden = shown > 0 || cards.length === 0
}

for (const chip of chips) {
  chip.setAttribute('aria-pressed', 'false')
  chip.addEventListener('click', () => {
    chip.setAttribute('aria-pressed', chip.getAttribute('aria-pressed') === 'true' ? 'false' : 'true')
    apply()
  })
}
q.addEventListener('input', apply)
