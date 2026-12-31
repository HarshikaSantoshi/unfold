// Inline the single production entry so the same artifact works on disk and on static hosts.
import {readFileSync,writeFileSync} from 'node:fs'
const file='dist/index.html'
const read=name=>readFileSync(name,'utf8')
let html=read(file)
html=html.replace(/<script [^>]*src="\/?(assets\/[^"]+.js)"[^>]*><\/script>/g,
  (_,src)=>'<script type="module">'+read('dist/'+src).replaceAll('</script','<\\/script')+'</script>')
html=html.replace(/<link rel="stylesheet" [^>]*href="\/?(assets\/[^"]+.css)"[^>]*>/g,
  (_,href)=>'<style>'+read('dist/'+href)+'</style>')
if(html.includes('src="/assets/')||html.includes('href="/assets/'))throw Error('Unbundled static asset')
// The local artifact stays portable. A Vercel build can provide its public
// hostname for crawlers that require absolute social image URLs.
const domain=process.env.VERCEL_PROJECT_PRODUCTION_URL||process.env.VERCEL_URL
if(domain&&/^[a-z0-9.-]+$/i.test(domain)){
  html=html.replaceAll('content="/unfold.jpg"', 'content="https://'+domain+'/unfold.jpg"')
}
writeFileSync(file,html)
