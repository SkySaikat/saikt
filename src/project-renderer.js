const escapeHtml=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const list=items=>`<ul>${items.map(t=>`<li>${escapeHtml(t)}</li>`).join('')}</ul>`;
const external=(url,label,className='button')=>`<a class="${className}" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
const links=p=>`${p.url?external(p.url,'Visit the website'):''}${p.repo?external(p.repo,'View the source',p.url?'button quiet':'button'):''}`;

export function projectImage(p,lazy=true){
  const alt=p.illustration?`Illustration for ${p.title}`:p.imageAlt||`${p.title} website preview`;
  return `<img src="${p.image}" alt="${escapeHtml(alt)}" width="1500" height="1000"${lazy?' loading="lazy"':''}>`;
}

// Every project and its notes are in the static HTML; the dialog shows the same content.
export function renderProjectCard(p){
  return `<article id="project-${p.id}" class="row" data-id="${p.id}"><div class="row-open">${projectImage(p)}<h3><button type="button" data-project="${p.id}">${escapeHtml(p.title)}</button></h3><span class="row-about">${escapeHtml(p.subtitle)}</span></div><details class="notes"><summary>Project notes</summary><p>${escapeHtml(p.description)}</p>${list(p.features)}<h4>How it is built</h4>${list(p.architecture)}${links(p)}</details></article>`;
}

export function renderFeatured(p,index){
  return `<article class="feature" data-index="${index}"><div class="feature-copy"><h3>${escapeHtml(p.title)}</h3><p>${escapeHtml(p.subtitle)}</p><p class="tools">${p.tags.map(escapeHtml).join(', ')}</p><button type="button" class="button" data-project="${p.id}">Open project</button></div><button type="button" class="feature-pane" data-project="${p.id}" tabindex="-1" aria-hidden="true">${projectImage(p)}</button></article>`;
}

export function renderProjectDetail(p){
  return `${projectImage(p,false)}<div class="detail-copy"><h2 id="project-dialog-title">${escapeHtml(p.title)}</h2><p class="big">${escapeHtml(p.description)}</p><div class="detail-columns"><div><h3>What it does</h3>${list(p.features)}</div><div><h3>How it is built</h3>${list(p.architecture)}<p class="tools">${p.tags.map(escapeHtml).join(', ')}</p></div></div><div class="actions">${links(p)||`<a class="button" href="mailto:hi@saikatchowdhury.com?subject=${encodeURIComponent(`Tell me about ${p.title}`)}">Ask me about this project</a>`}</div></div>`;
}

export function renderExpertise(items){
  return items.map((item,i)=>`<details id="expertise-${i+1}" class="skill" data-part="${item.part}" ${i===0?'open':''}><summary><h3>${escapeHtml(item.title).replace('e-commerce','<span class="together">e-commerce</span>')}</h3></summary><div class="skill-body"><p class="part"><strong>${escapeHtml(item.partName)}.</strong> ${escapeHtml(item.partNote)}</p><p>${escapeHtml(item.description)}</p><p class="tools">${item.skills.map(escapeHtml).join(', ')}</p></div></details>`).join('');
}
