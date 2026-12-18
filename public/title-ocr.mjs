import {createOCREngine} from './vendor/ocr/tesseract-wasm.mjs'

export async function createBattleTitleReader(wasmBinary,model){
  const engine=await createOCREngine({wasmBinary})
  engine.loadModel(model)
  engine.setVariable('tessedit_pageseg_mode','7') // The banner has a single line.
  engine.setVariable('user_defined_dpi','300')
  return image=>{
    engine.loadImage(image)
    try{
      const words=engine.getTextBoxes('word')
      if(words.some(word=>word.confidence<.82))return null
      const name=words.map(word=>word.text).join(' ').trim()
      if(!/^[A-Z][A-Z0-9 '\u2019-]{1,59}$/i.test(name))return null
      return name.toLowerCase().replace(/(^|[ -])[a-z]/g,letter=>letter.toUpperCase())
    }finally{
      engine.clearImage()
    }
  }
}

let reader
export async function readBattleTitle(image){
  reader??=Promise.all(['tesseract-core-fallback.wasm','eng.traineddata'].map(async file=>{
    const response=await fetch(new URL('./vendor/ocr/'+file,import.meta.url))
    if(!response.ok)throw Error('Could not load title reader')
    return response.arrayBuffer()
  })).then(([wasm,model])=>createBattleTitleReader(wasm,model))
    .catch(error=>{reader=null;throw error})
  return (await reader)(image)
}
