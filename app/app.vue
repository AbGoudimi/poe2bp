<script setup>
import { mount } from './lib/workbench.mjs'
const root = ref(null)
const config = useRuntimeConfig()
let cleanup
onMounted(() => { cleanup = mount(root.value, config.app.baseURL) })
onBeforeUnmount(() => cleanup?.())
</script>

<template>
  <div ref="root" id="forge">
    <header id="suite-header">
      <div class="wrap top">
        <a href="#tools" class="brand" aria-label="Atlas Forge home">
          <svg viewBox="0 0 52 52" width="44" height="44" fill="none" stroke="currentColor">
            <circle cx="26" cy="26" r="19"/><circle cx="26" cy="26" r="16" stroke-dasharray="1 3"/>
            <path d="M26 1 32 20 51 26 32 32 26 51 20 32 1 26 20 20Z" fill="#141518" stroke-width="1.7"/>
            <path d="m26 7 4 16 14 3-14 3-4 16-4-16-14-3 14-3Z" fill="currentColor"/>
            <path d="m26 19 5 7-5 7-5-7Z" fill="#241d10"/>
          </svg>
          Atlas Forge
        </a>
        <nav id="nav" class="site-links" aria-label="Main"></nav>
        <button data-act="sources" class="quiet" id="book">Sources</button>
      </div>
    </header>
    <div class="scene">
      <div class="wrap hero">
        <div class="eyebrow"><span class="diamond"></span> PATH OF EXILE 2 <span class="patch">1.0.1 · HF 5</span></div>
        <h1 id="title">Endgame tools</h1>
        <div id="modes" class="switch"></div>
      </div>
    </div>
    <main class="wrap">
      <div id="warning" role="alert"></div>
      <div id="controls"></div>
      <div id="view"></div>
      <noscript>Enable JavaScript for the local crafting tools.</noscript>
    </main>
    <footer class="wrap"><span>Atlas Forge · Unofficial fan tool. Not affiliated with or endorsed by Grinding Gear Games.</span><button class="text" data-act="backup">Backup &amp; restore</button></footer>
    <dialog id="modal"></dialog>
    <div id="toast" role="status"></div>
  </div>
</template>
