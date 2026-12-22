import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'

export async function inspect({width=1280,height=800,dpr=1,gpu=false}={}) {
  await mkdir('test-results',{recursive:true})
  const browser=await chromium.launch({
    channel:process.env.PLAYWRIGHT_CHANNEL || (process.platform==='win32'?'chromium':undefined),
    args: gpu?['--enable-unsafe-webgpu']:[]
  })
  let page
  try{page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr})}
  catch(error){await browser.close();throw error}
  const errors=[]
  page.on('console',m=>{
    if (m.type()==='error' || /GPUValidationError|validation error|THREE\.WebGLProgram: Shader Error/.test(m.text())) errors.push(m.text())
    if (m.type()==='error'||m.type()==='warning') console.log(m.text().slice(0,3200))
  })
  page.on('pageerror',err=>{errors.push(err.message);console.error(err.stack?.slice(0,2600))})
  return {browser,page,errors}
}
