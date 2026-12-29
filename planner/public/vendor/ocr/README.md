# Battle title OCR

`tesseract-wasm.mjs` and `tesseract-core-fallback.wasm` come from the [tesseract-wasm 0.11.0 package](https://www.npmjs.com/package/tesseract-wasm/v/0.11.0). The package's `dist/lib.js` is served with an `.mjs` extension. The WebAssembly build uses [Tesseract 5.3.0, Leptonica 1.83.1 and Emscripten 3.1.31](https://github.com/robertknight/tesseract-wasm/blob/v0.11.0/third_party_versions.mk). The JavaScript bundle includes [Comlink](https://github.com/GoogleChromeLabs/comlink).

`eng.traineddata` comes from [tessdata_fast 4.1.0](https://github.com/tesseract-ocr/tessdata_fast/blob/4.1.0/eng.traineddata). Tesseract, Comlink and the English model use [Apache 2.0](LICENSE-apache-2.0.txt). The licenses for [tesseract-wasm](LICENSE-tesseract-wasm.md), [Leptonica](LICENSE-leptonica.txt) and [Emscripten](LICENSE-emscripten.txt) are included here.
