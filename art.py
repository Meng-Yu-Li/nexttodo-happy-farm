import re,json
# 固定调色板：作物/害虫/道具/土地的颜色跟主题无关，引用 --fq-*（farm-quadrant 前缀）。
# 色板的数值在 main.ts 顶部注入（避免十六进制色被构建进 HTML 后触发宿主固定色检查）。
# 描边与阴影仍用 var(--nt-text)，深色主题自动反色保证对比度。
out=['<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" style="position:absolute">']
def sym(k,d):
 out.append(f'<symbol id="{k}" viewBox="0 0 64 64">{d}</symbol>')
def use(k):return f'<use href="#{k}"/>'
def path(d,c='currentColor'):return f'<path fill="{c}" d="{d}"/>'
def dot(x,y,r,c='currentColor'):return f'<circle fill="{c}" cx="{x}" cy="{y}" r="{r}"/>'
leaf='var(--fq-leaf)'; sun='var(--fq-sun)'; paper='var(--fq-paper)';ink='var(--fq-ink)'
def draw(k,d):
 sym(k,'<ellipse cx="35" cy="55" rx="21" ry="4" opacity=".13" fill="var(--nt-text)"/><g stroke="var(--nt-text)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+d+'</g>')
def mix(a,b,n=65):return f'color-mix(in srgb,{a} {n}%,{b})'
def oval(x,y,w,h,c='currentColor',angle=0):
 return f'<ellipse cx="{x}" cy="{y}" rx="{w}" ry="{h}" fill="{c}" transform="rotate({angle} {x} {y})"/>'
def group(d,t):return f'<g transform="{t}">{d}</g>'
def line(d):return path(d,'none')
def glint(x,y):return f'<path d="M{x} {y}q2 -5 7 -6" fill="none" stroke="{paper}" opacity=".82" stroke-width="3.5"/>'
red='var(--fq-red)'
lime=mix(leaf,sun,70)
cream=mix(paper,sun,80)
pink=mix(red,paper,50)
soil=path('M9 55 Q14 45 25 47 Q38 37 55 55Z',mix(sun,ink))
shoot=path('M32 48Q34 38 30 29M30 31Q8 31 9 14Q28 11 30 31Z',leaf)+path('M31 32Q30 10 54 9Q55 31 31 32Z',lime)+line('M30 31L18 21M31 32L45 18')
draw('young',soil+shoot)
def fan(n,wide=8,point=False):
 d=''
 for i in range(n):
  angle=(i-(n-1)/2)*108/(n-1)
  color=[leaf,lime,mix(leaf,paper,70)][i%3]
  blade=path(f'M32 53Q{32-wide*2} 27 32 7Q{32+wide*2} 27 32 53Z',color) if point else oval(32,31,wide,22,color)
  d+=group(blade+line('M32 52V24'),f'rotate({angle:.1f} 32 52)')
 return group(d,'translate(5 6) scale(.84)')
draw('grow',fan(4,8,True)+soil)
crown=path('M32 22Q13 21 11 8Q25 5 32 17Q41 3 53 10Q47 23 32 22Z',leaf)+line('M32 23L30 8')
def blossom(n,roundness,core):
 petals=''.join(group(oval(32,18,roundness,12),f'rotate({i*360/n:.1f} 32 32)') for i in range(n))
 return petals+dot(32,32,core,sun)+dot(30,30,2,cream)
def berries(coords,r):
 return ''.join(dot(x,y,r)+glint(x-r*.6,y) for x,y in coords)
def ripe(a,i):
 d=crown; accent=red
 if a=='狗尾草':
  return path('M17 57Q20 28 41 13M23 38Q4 35 9 21Q23 25 23 38M21 47Q42 23 52 38Q40 50 21 47',leaf)+oval(39,20,9,18,sun,44)+line('M28 32L50 10M33 26L32 16M40 20L48 21'),sun
 if a=='圣诞树':
  return path('M27 57V46H37V57Z',sun)+path('M32 9L14 29H21L9 42H17L6 51H58L47 42H54L43 29H50Z',leaf)+dot(32,9,5,sun)+dot(22,38,4,red)+dot(39,31,3,sun)+dot(40,46,4,cream),leaf
 if a=='山河枫':
  return path('M32 59V46L10 48L15 40L4 26L18 29L14 15L25 23L32 5L39 23L50 15L46 29L60 26L49 40L54 48L32 46ZM32 46V21M32 46L17 34M32 46L47 34'),red
 if a=='百花蜜':return path('M16 17H48V25Q63 49 45 55H19Q1 49 16 25Z',sun)+path('M13 12H51V21H13Z',cream)+line('M22 33L32 27L42 33V44L32 50L22 44Z')+glint(15,36),sun
 if a=='灯球花':return oval(32,30,23,20,red)+oval(32,30,12,20,red)+path('M22 6H42V12H22ZM22 48H42V53H22ZM32 53V60',sun),red
 if a=='爆竹花':return ''.join(group(path('M22 14H36V49H22Z',red)+path('M22 18H36V23H22ZM22 40H36V45H22Z',sun)+line('M29 14V7'),f'translate({x} 0) rotate({r} 30 39)') for x,r in [(-10,-20),(14,18),(2,0)]),red
 if a=='豆芽':return ''.join(path(f'M{x} 54q-12 -22 1 -34',cream)+oval(x+2,18,9,6,lime,ang) for x,ang in [(19,-25),(41,15)])+soil,lime
 if a=='白萝卜' or a in ['红薯','山药','甜菜','竹笋','洋葱','腊八蒜']:
  accent={'白萝卜':paper,'红薯':mix(red,ink),'山药':cream,'竹笋':sun,'腊八蒜':lime,'洋葱':pink}.get(a,red)
  if a=='竹笋':return path('M9 48Q14 21 36 5Q53 24 55 48Q33 62 9 48Z')+line('M14 33Q29 38 42 23M23 21L48 34M10 44Q31 53 52 37'),accent
  if a in ['洋葱','腊八蒜']:return path('M30 7Q29 17 15 27C-7 64 70 64 49 27Q35 16 35 7Z')+line('M30 21Q12 45 28 54M35 21Q53 45 36 54')+glint(16,36),accent
  return group(d+path('M15 31C13 14 52 13 49 33Q47 46 31 59Q17 49 15 31Z')+line('M16 34L26 35M45 42L37 42')+glint(22,30),'rotate(17 32 32)'),accent
 if a=='草莓':
  return path('M9 29Q10 12 31 18Q53 12 55 29Q52 49 32 58Q12 48 9 29Z')+path('M32 18L16 10L21 20L13 24L27 24L32 31L37 24L50 23L42 18L48 10Z',leaf)+''.join(oval(x,y,1.5,2,cream) for x,y in [(21,32),(42,32),(28,39),(37,44),(31,50)]),red
 if a in ['向日葵','雪绒花','棉花','雪莲','花椰菜'] or re.search('花|兰|梅$|玫瑰|菊|桔梗|白芍|茉莉|栀子|芍药|牡丹|百合|郁金香|昙花|满天星|薰衣草',a) and a not in ['青梅','乌梅','花椒','火龙果']:
  if a=='向日葵':return blossom(12,5,12)+dot(32,32,10,mix(ink,sun)),sun
  if a in ['郁金香','百合']:return path('M32 56V33Q10 36 12 8L25 17L32 6L40 17L52 8Q52 36 32 33Z')+path('M32 54Q15 56 9 38Q25 38 32 54Q43 33 56 38Q46 55 32 54Z',leaf),pink
  if '玫瑰' in a:return blossom(6,11,8)+path('M16 30Q22 14 38 19Q53 25 41 41Q29 51 21 36Q15 25 32 24Q42 26 35 34L30 32Z'),{'七夕玫瑰':red,'蓝玫瑰':mix(leaf,ink),'七彩玫瑰':pink}[a]
  return blossom(5+i%6,6+i%5,6+i%4),paper if a in ['雪莲','棉花','梨花','雪绒花','茉莉'] else [red,sun,pink,cream,mix(red,sun)][i%5]
 if a=='仙人掌':return path('M24 55V44Q5 44 7 24Q12 17 18 24V32H24V14Q32 3 40 14V26H46V20Q53 12 57 20Q61 38 40 38V55Z',leaf)+dot(32,10,6,pink)+line('M32 21V45'),leaf
 if re.search('菇|灵芝',a):
  return path('M25 29L19 53Q32 61 45 53L39 29Z',cream)+path('M6 33C8 0 56 0 58 33Q34 43 6 33Z')+dot(37,20,5,paper)+dot(47,29,3,sun)+glint(15,26),[red,cream,mix(red,ink),sun][i%4]
 if re.search('玉米|菠萝',a):
  return oval(32,29,17,23)+line('M17 20H47M15 29H49M18 38H46M27 8V44M37 8V44')+path('M32 56Q8 53 6 25Q25 30 32 56Q39 27 58 25Q54 54 32 56Z',leaf),sun if a!='玉米' else cream
 if re.search('麦|米|青稞|香茅|薏',a):
  return line('M32 57V8')+''.join(oval(x,y,6,11,'currentColor',ang) for x,ang in [(23,-45),(41,45)] for y in (17,31,45)),[sun,cream,lime,mix(sun,ink)][i%4]
 if re.search('叶|菜|草|藤|苗|艾青|香椿|榆钱|甘蓝|韭|芦荟|牛至|欧芹|豌豆尖|树|粽香|月桂|苎麻|银杏|菊苣',a):
  return fan(3+i%4,5+i%7,i%2==0)+path('M16 40Q27 39 32 53Q37 39 48 40Q43 58 32 56Q20 58 16 40Z',lime),leaf
 if a=='香蕉':return path('M6 32Q46 49 42 8L50 7Q61 61 15 52Z')+line('M11 40Q47 54 48 16'),sun
 if a in ['豌豆','豇豆','毛豆','黄瓜','西葫芦','秋葵','苦瓜','小辣椒','芦笋','茄子']:
  body=path('M8 50Q31 37 28 16Q32 5 47 11Q58 19 48 38Q37 57 8 50Z')+path('M30 19Q30 6 43 9L54 5L47 14L49 25L40 19Z',leaf)
  return body+(''.join(dot(x,y,5,lime) for x,y in [(38,24),(33,36),(23,44)]) if '豆' in a else glint(32,32)),{'茄子':mix(red,ink,44),'小辣椒':red}.get(a,[leaf,lime][i%2])
 if a in ['西瓜','冬瓜','大南瓜','哈密瓜','椰子','香水椰子']:
  return crown+oval(32,36,25,20)+oval(32,36,15,20)+oval(32,36,6,20)+glint(12,34),{'大南瓜':mix(sun,red),'西瓜':leaf,'冬瓜':lime,'椰子':mix(sun,ink)}.get(a,cream)
 if a in ['樱桃','樱桃番茄','枸杞','茱萸果','荔枝','龙眼']:
  return path('M18 37L33 9L46 40M33 9Q15 5 10 17Q25 21 33 9',leaf)+berries([(18,37),(45,42)],13),sun if a=='龙眼' else red
 if a in ['葡萄','桑葚','醋栗','蔓越莓','花椒','山楂']:
  return crown+berries([(18,26),(32,26),(46,26),(25,38),(39,38),(32,49)],9),mix(red,ink,48) if a in ['葡萄','桑葚'] else red
 if re.search('豆|果仁|核桃|松子|板栗|榛子|开心果|决明子|夏威夷果',a):
  return oval(31,32,20,26,'currentColor',38)+line('M15 49Q31 48 30 31T46 15')+glint(18,28),[cream,mix(sun,ink),red,leaf][i%4]
 if a in ['梨','芒果','枇杷','刺梨']:
  return crown+path('M23 20Q32 13 41 20C43 32 58 30 53 46Q48 58 30 56Q7 57 11 40Q13 32 23 20Z')+glint(18,41),sun
 if a in ['番茄','牛心番茄','柿子','彩椒']:
  return oval(32,34,24,21)+path('M32 16L11 12L23 21L16 28L32 23L46 29L42 20L54 12L35 16V6H31Z',leaf)+glint(14,35),sun if a=='柿子' else red
 return crown+oval(32,36,19+i%5,21)+glint(19,32)+line('M30 52L34 51'),[red,sun,pink,mix(red,sun),lime,cream,mix(red,ink)][i%7]
catalog=open('src/game.ts').read().split('const seeds: Seed[] = [')[1].split('];')[0]
for i,row in enumerate(catalog.strip().splitlines()):
 code,a,*_=json.loads(row.strip().rstrip(','))
 key='crop-'+code+'-'
 body,color=ripe(a,i)
 sym(key+'young',use('young'))
 sym(key+'grow',use('grow')+group(f'<g color="{color}">'+body+'</g>','translate(25 8) scale(.51)'))
 draw(key+'ripe',f'<g color="{color}">'+body+'</g>')
for k,c in zip(['common','red','black','gold'],[leaf,red,ink,sun]):
 draw('soil-'+k,path('M6 27L32 12L58 27V39L32 54L6 39Z',c)+path('M6 27L32 42L58 27M32 42V54M16 32L42 18M24 37L50 22','none')+dot(49,36,3,paper))
for i,k in enumerate(['aphid','locust','mosquito','snail','ladybug']):
 draw('bug-'+k,path('M21 24L14 9M36 23L44 8M13 52L22 37L7 31M52 51L43 37L57 31','none')+dot(30,21,11,ink)+[dot(32,38,17,leaf),path('M10 54L25 21L55 53L32 42Z',leaf),path('M31 38Q-4 9 9 41Q20 58 31 38Q65 9 55 41Q43 58 31 38L33 57',paper),dot(35,37,18,sun)+path('M24 37a11 11 0 1 1 11 11','none'),dot(32,38,18,red)+dot(24,36,4,ink)+dot(40,40,4,ink)+path('M32 21V56','none')][i])
paths={'water2':'M32 6Q74 55 32 57Q-10 55 32 6Z','fert1':'M22 7H42V14H38V26L55 53H9L26 26V14H22ZM19 37H45','pestkill':'M15 8H51V17H37L34 28L46 35V55H16V36L25 24V17H15ZM40 17L50 27','droughtkit':'M8 20H56L49 54H15ZM16 20Q32 -6 48 20M11 30H53','sprinkler':'M12 55V25Q15 3 36 13L41 20M25 31Q39 6 55 31ZM29 38V46M40 38V53M51 38V46','lock':'M11 26H53V55H11ZM19 26V18A13 13 0 0 1 45 18V26M32 37V45','basket':'M6 25H58L50 53H14ZM14 25L26 9M50 25L38 9M24 34V45M40 34V45','gift':'M9 23H55V54H9ZM32 23Q-5 6 22 7L32 23Q66 6 42 7L32 23V54M9 33H55','shovel':'M10 33L30 53Q4 62 10 33ZM20 43L47 16M35 8L55 28L57 6Z','cloud':'M17 48Q-5 43 12 27Q18 5 38 19Q51 16 52 29Q68 44 48 48Z','star':'M32 5L40 22L59 25L45 39L48 57L32 48L16 57L19 39L5 25L24 22Z','repeat':'M8 23H54L42 10M56 41H10L22 54','moon':'M40 7A25 25 0 1 0 57 42Q23 44 40 7Z','trash':'M12 18H52L47 56H17ZM6 18H58M23 17V9H41V17M26 27V45M38 27V45','plus':'M32 10V54M10 32H54'}
for k,d in paths.items():draw(('prop-' if k in list(paths)[:5] else 'ui-')+k,path(d,sun if k in ['star','moon','basket','lock'] else leaf))
draw('ui-clock',dot(32,32,25,paper)+path('M32 14V32L45 40','none'))
draw('ui-sun',dot(32,32,17,sun)+path('M32 5V11M32 53V59M5 32H11M53 32H59M13 13L18 18M46 46L51 51M13 51L18 46M46 18L51 13','none'))
draw('ui-coin',dot(32,32,25,sun)+dot(32,32,16,sun)+path('M32 21L39 32L32 43L25 32Z',paper))
open('assets/icons.svg','w').write('\n'.join(out+['</svg>']))
