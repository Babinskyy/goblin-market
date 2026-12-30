// Run from the repository root with Node and ImageMagick 7.
// Each crop has a sample of the background at (2, 2).
import {execFileSync} from 'node:child_process'

const units = {
  warrior:'370x328+24+12', sapper:'360x328+430+12', witch:'406x337+794+3',
  orc:'370x365+425+340', archer:'368x365+800+340',
}
const items = {
  blade:'150x148+38+764', armor:'148x148+222+764', poison:'150x148+402+764',
  amulet:'143x151+585+762', bow:'150x148+762+764', life:'146x151+944+762',
  gold:'141x141+1125+766', food:'155x145+1302+764', metal:'148x141+1489+766',
}
const icons = {
  coin:'54x54+1241+14', ration:'60x60+1389+9', bar:'62x56+1544+13',
  heart:'64x64+686+832', sword:'80x80+502+826',
}

function extract(sheet, crops, fuzz) {
  for (const [id, geometry] of Object.entries(crops)) {
    const crop = [`docs/art-reference/${sheet}.png`, '-crop', geometry, '+repage']
    const bg = execFileSync('magick', [...crop, '-format', '%[pixel:p{2,2}]', 'info:']).toString()
    // Close gaps in dark outlines and remove isolated specks before softening the mask.
    execFileSync('magick', [...crop,
      '(', '+clone', '-fuzz', fuzz, '-transparent', bg, '-alpha', 'extract',
      '-morphology', 'Close', 'Disk:2', '-define', 'connected-components:area-threshold=14',
      '-define', 'connected-components:mean-color=true', '-connected-components', '8',
      '-blur', '0x0.5', ')', '-compose', 'CopyOpacity', '-composite',
      '-strip', `PNG32:assets/${id}.png`])
  }
}

extract('jednostki-i-przedmioty', units, '6%')
extract('jednostki-i-przedmioty', items, '3%')
extract('rekrutacja', icons, '3%')
