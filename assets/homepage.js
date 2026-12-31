(function () {
  'use strict';
  const topics = {
    quarterbacks: { title: 'Quarterbacks', summary: 'Acquisition, opportunity and the economics of finding your quarterback.' },
    'running-backs': { title: 'Running Backs', summary: 'Draft value, usage, efficiency and sustained opportunity.' },
    'offensive-line': { title: 'Offensive Line', summary: 'Positional transitions and the value of investing in offensive linemen.' },
    'draft-economics': { title: 'Draft Economics', summary: 'Expectations, draft capital, opportunity cost and draft return.' }
  };
  const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value + 'T00:00:00Z')) &&
    new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value;
  const nonempty = value => typeof value === 'string' && value.trim().length > 0;
  const safeHref = value => {
    if (!nonempty(value) || /[\u0000-\u001f\u007f\\]/.test(value) || value.trim().startsWith('//')) return null;
    try { const url = new URL(value.trim(), 'https://patton.football/'); return url.protocol === 'https:' && !url.username && !url.password ? url.href : null; }
    catch { return null; }
  };
  function normalize(raw) {
    const entries = (raw, kind) => {
      const seen = new Set();
      if (!Array.isArray(raw)) return [];
      return raw.flatMap(item => {
        if (!item || typeof item !== 'object' || !nonempty(item.title) || !nonempty(item.summary) || !validDate(item.date)) return [];
        const url = safeHref(item.url), toolUrl = safeHref(item.toolUrl);
        if (kind === 'article' && (!url || !Object.hasOwn(topics, item.topic))) return [];
        if (kind === 'observation' && !url && !toolUrl) return [];
        const key = kind === 'article' ? url : [item.date, item.title.trim()].join('|');
        if (seen.has(key)) return [];
        seen.add(key);
        return [{title:item.title.trim(),summary:item.summary.trim(),date:item.date,topic:item.topic,url,toolUrl,context:nonempty(item.context)?item.context.trim():''}];
      }).sort((a,b) => b.date.localeCompare(a.date));
    };
    return {articles: entries(raw?.articles, 'article'), observations: entries(raw?.observations, 'observation')};
  }
  function buildView(raw) {
    const {articles, observations} = normalize(raw);
    return {
      articles, observations,
      activeTopics: Object.entries(topics).flatMap(([id, topic]) => {
        const items = articles.filter(article => article.topic === id);
        return items.length ? [{id, ...topic, items}] : [];
      }),
      order: articles.length ? ['writing','observations','tools','topics'] : observations.length ? ['observations','tools','writing','topics'] : ['tools','writing','observations','topics']
    };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = {normalize,buildView,safeHref,validDate};
  if (typeof document === 'undefined') return;

  const $ = id => document.getElementById(id);
  const element = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  const link = (href, text, cls) => {
    const node = element('a', cls, text);
    node.href = href;
    return node;
  };
  const dateLabel = value => new Intl.DateTimeFormat('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'}).format(new Date(value+'T00:00:00Z'));
  const makeTime = item => {
    const t = element('time','article-date',dateLabel(item.date)); t.dateTime = item.date; return t;
  };
  function renderArticle(item, feature) {
    const card = element('article', feature ? 'feature' : 'note article-card');
    const block = feature ? element('div','feature-copy') : card;
    block.append(element('span','tool-kicker',topics[item.topic].title));
    const h = element('h3'); h.append(link(item.url,item.title,'article-link')); block.append(h);
    block.append(element('p',null,item.summary),makeTime(item));
    if (feature) {
      card.append(block);
      const aside = element('aside','feature-side');
      aside.append(element('span','tool-kicker','Article collection'),element('div','collection-title',topics[item.topic].title),element('p',null,topics[item.topic].summary),link('#topic-'+item.topic,'Explore this topic','plain-link'));
      card.append(aside);
    }
    return card;
  }
  function renderObservation(item) {
    const card=element('article','note');
    card.append(makeTime(item));
    if (item.context) card.append(element('span','tool-kicker',' · '+item.context));
    const heading=element('h3'); if(item.url) heading.append(link(item.url,item.title,'article-link')); else heading.textContent=item.title;
    card.append(heading,element('p',null,item.summary));
    if(item.toolUrl) card.append(link(item.toolUrl,'Explore the underlying tool','plain-link'));
    return card;
  }
  let raw={};
  try { raw=JSON.parse($('published-content').textContent); }
  catch { console.warn('Homepage content could not be read. Static homepage remains available.'); }
  const view=buildView(raw), published=$('published-articles'), observations=$('published-observations'), collections=$('published-topics'), container=$('sections');
  if(view.articles.length){
    $('writing-empty').hidden=true; published.hidden=false;
    published.append(renderArticle(view.articles[0],true));
    if(view.articles.length>1){
      const latest=element('div','note-grid');
      view.articles.slice(1,3).forEach(item=>latest.append(renderArticle(item,false))); published.append(latest);
    }
    for (const topic of view.activeTopics){
      const card=element('article','collection');card.id='topic-'+topic.id;card.append(element('h3',null,topic.title),element('p',null,topic.summary));
      const list=element('ul');
      for (const item of topic.items){const li=element('li');li.append(link(item.url,item.title));list.append(li);}
      card.append(list);collections.append(card);
    }
    $('topics').hidden=false; $('topics-nav').hidden=false;
  }
  if(view.observations.length){
    $('observations').hidden=false; $('observations-nav').hidden=false;
    view.observations.slice(0,4).forEach(item=>observations.append(renderObservation(item)));
    if(view.observations.length>4){
      const archive=element('details','observation-archive'); archive.append(element('summary',null,'Earlier observations'));
      const list=element('ul');
      for (const item of view.observations.slice(4)){const li=element('li');li.append(renderObservation(item));list.append(li);}
      archive.append(list);$('observations').append(archive);
    }
  }
  view.order.forEach(id=>container.appendChild($(id)));
  const menu=document.querySelector('.dropdown');
  if(menu){
    document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.open=false;});
    menu.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.open=false;menu.querySelector('summary').focus();}});
    // Keep the desktop hover behavior and the native keyboard/touch disclosure.
    menu.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')menu.open=true;});
    menu.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!menu.contains(document.activeElement))menu.open=false;});
  }
})();
