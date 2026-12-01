const select = value => document.querySelector(value);
const all = value => [...document.querySelectorAll(value)];
const itemMap = new Map(dishes.map(dish => [dish.id,dish]));
const cartKey = 'basket-'+document.body.className;
let cart = {};
function readCart(){
  try{
    const saved=JSON.parse(localStorage.getItem(cartKey))||{};
    cart=Object.fromEntries(Object.entries(saved).filter(([id,qty])=>itemMap.has(id)&&Number.isSafeInteger(qty)&&qty>0&&qty<=99));
  }catch{cart={};}
}
function persist(){
  try{localStorage.setItem(cartKey,JSON.stringify(cart));}catch{}
  renderCart();
}
function element(tag,text,cls){
  const node=document.createElement(tag);
  if(text!==undefined) node.textContent=text;
  if(cls) node.className=cls;
  return node;
}
function renderCart(){
  const rows=Object.entries(cart);
  const target=select('#cartItems');
  target.replaceChildren();
  let sum=0, unknown=false,count=0;
  for(const [id,q] of rows){
    const x=itemMap.get(id);
    count+=q;
    if(x.price===null) unknown=true;
    else sum+=x.price*q;
    const row=element('div',undefined,'cart-line');
    const info=element('div');
    info.append(element('strong',x.name),element('span',[x.weight,x.price===null?'Цена по запросу':(x.price*q)+' ₽'].filter(Boolean).join(' · ')));
    const ctrl=element('div',undefined,'qty');
    for(const delta of [-1,0,1]){
      if(!delta){ctrl.append(element('b',String(q)));continue;}
      const button=element('button',delta<0?'−':'+');
      button.setAttribute('aria-label',(delta<0?'Убрать одну порцию: ':'Добавить порцию: ')+x.name);
      button.disabled=delta>0&&q>=99;
      button.addEventListener('click',()=>change(id,delta));
      ctrl.append(button);
    }
    row.append(info,ctrl);target.append(row);
  }
  if(!rows.length){
    const empty=element('div',undefined,'emptycart');
    const link=element('a','Выбрать блюда','textlink');link.href='menu.html';
    empty.append(element('h3','Корзина пуста'),element('p','Добавьте блюда из меню.'),link);
    target.append(empty);
  }
  select('#summary').textContent=rows.length?(unknown?'Итого уточнит заведение':'Итого по меню · '+sum.toLocaleString('ru-RU')+' ₽'):'';
  select('#checkout').hidden=!rows.length;
  all('[data-count]').forEach(node=>node.textContent=String(count));
}
function change(id,delta){
  if(!itemMap.has(id))return;
  const next=(cart[id]||0)+delta;
  if(next>99){toast('Максимум 99 порций');return;}
  if(next<=0)delete cart[id];else cart[id]=next;
  persist();
}
let timeout;
function toast(message){
  const node=select('.toast');node.textContent=message;
  clearTimeout(timeout);timeout=setTimeout(()=>node.textContent='',1800);
}
readCart();renderCart();
window.addEventListener('storage',event=>{if(event.key===cartKey){readCart();renderCart();}});
all('[data-add]').forEach(button=>button.addEventListener('click',()=>{
  const id=button.dataset.add;
  if(cart[id]>=99){toast('Максимум 99 порций');return;}
  change(id,1);toast('В корзине · '+cart[id]+' шт.');
}));
all('[data-cart]').forEach(button=>button.addEventListener('click',()=>select('#bag').showModal()));
all('[data-close]').forEach(button=>button.addEventListener('click',()=>button.closest('dialog').close()));
all('dialog').forEach(dialog=>dialog.addEventListener('click',event=>{
  if(event.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();
}));
all('[data-theme]').forEach(button=>button.addEventListener('click',()=>{
  const mode=document.documentElement.dataset.mode==='light'?'dark':'light';
  document.documentElement.dataset.mode=mode;
  try{localStorage.setItem('theme',mode);}catch{}
}));
all('[data-scene]').forEach(button=>button.addEventListener('click',()=>{
  const image=select('.film img');
  image.src=button.querySelector('img').src;
  image.alt=button.getAttribute('aria-label');
  all('[data-scene]').forEach(other=>other.setAttribute('aria-pressed',String(other===button)));
}));
all('[data-zoom]').forEach(button=>button.addEventListener('click',()=>{
  const image=select('#zoomimg');image.src=button.dataset.zoom;image.alt=button.dataset.title;
  select('#zoomtitle').textContent=image.alt;select('#zoom').showModal();
}));
if(select('#search')){
  const filters=all('[data-filter]'),cards=all('.catalog .item');
  const params=new URLSearchParams(location.search);
  let cat=filters.some(button=>button.dataset.filter===params.get('cat'))?params.get('cat'):'';
  select('#search').value=params.get('q')||'';
  const norm=text=>text.trim().toLocaleLowerCase('ru').replaceAll('ё','е');
  function filter(){
    const query=norm(select('#search').value);
    let count=0;
    for(const card of cards){
      card.hidden=!!(cat&&cat!==card.dataset.cat)||!norm(card.dataset.match).includes(query);
      if(!card.hidden)count++;
    }
    filters.forEach(button=>{
      const active=button.dataset.filter===cat;
      button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));
    });
    select('#results').textContent='Найдено: '+count;
    select('#empty').hidden=count>0;
    const url=new URL(location.href);
    for(const [key,value] of [['cat',cat],['q',query]]){
      if(value)url.searchParams.set(key,value);else url.searchParams.delete(key);
    }
    history.replaceState(null,'',url);
  }
  filters.forEach(button=>button.addEventListener('click',()=>{cat=button.dataset.filter;filter();}));
  select('#search').addEventListener('input',filter);
  select('#reset').addEventListener('click',()=>{cat='';select('#search').value='';filter();});
  filter();
}
