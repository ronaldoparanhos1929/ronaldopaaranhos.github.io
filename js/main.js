(() => {
  const projects = Array.isArray(window.portfolioProjects) ? window.portfolioProjects : [];
  const grid = document.getElementById('projectGrid');
  const search = document.getElementById('projectSearch');
  const filters = document.getElementById('projectFilters');
  const emptyState = document.getElementById('emptyState');
  const dialog = document.getElementById('projectDialog');
  let activeFilter = 'Todos';

  const safeText = (value = '') => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

  function renderProjects() {
    const term = search.value.trim().toLocaleLowerCase('pt-BR');
    const visible = projects.filter(project => {
      const categoryMatch = activeFilter === 'Todos' || project.category === activeFilter;
      const searchable = [project.title, project.description, project.category, ...(project.technologies || [])].join(' ').toLocaleLowerCase('pt-BR');
      return categoryMatch && searchable.includes(term);
    });

    grid.innerHTML = visible.map(project => {
      const index = projects.indexOf(project);
      const tags = (project.technologies || []).slice(0, 3).map(tag => `<span class="project-tag">${safeText(tag)}</span>`).join('');
      return `<article class="project-card" tabindex="0" role="button" data-project-index="${index}" aria-label="Ver detalhes de ${safeText(project.title)}">
        <div class="project-image-wrap"><img class="project-image" src="${safeText(project.image)}" alt="Prévia de ${safeText(project.title)}" loading="lazy" onerror="this.style.opacity='.18';this.alt='Prévia não encontrada: ${safeText(project.title)}'"></div>
        <div class="project-info"><span class="project-category">${safeText(project.category)}</span><h3>${safeText(project.title)}</h3><p>${safeText(project.description)}</p><div class="project-meta"><div class="project-tags">${tags}</div><span class="project-arrow" aria-hidden="true">↗</span></div></div>
      </article>`;
    }).join('');
    emptyState.hidden = visible.length !== 0;
  }

  function openProject(index) {
    const project = projects[index];
    if (!project) return;
    document.getElementById('dialogImage').src = project.image;
    document.getElementById('dialogImage').alt = `Prévia de ${project.title}`;
    document.getElementById('dialogCategory').textContent = project.category;
    document.getElementById('dialogTitle').textContent = project.title;
    document.getElementById('dialogDescription').textContent = project.description;
    document.getElementById('dialogTags').innerHTML = (project.technologies || []).map(tag => `<span class="project-tag">${safeText(tag)}</span>`).join('');
    const link = document.getElementById('dialogLink');
    link.href = project.link || '#';
    link.style.display = project.link ? 'inline-flex' : 'none';
    dialog.showModal();
  }

  grid.addEventListener('click', event => {
    const card = event.target.closest('[data-project-index]');
    if (card) openProject(Number(card.dataset.projectIndex));
  });
  grid.addEventListener('keydown', event => {
    if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[data-project-index]')) {
      event.preventDefault(); openProject(Number(event.target.dataset.projectIndex));
    }
  });
  search.addEventListener('input', renderProjects);
  filters.addEventListener('click', event => {
    const button = event.target.closest('[data-filter]');
    if (!button) return;
    activeFilter = button.dataset.filter;
    filters.querySelectorAll('.filter-chip').forEach(chip => chip.classList.toggle('selected', chip === button));
    renderProjects();
  });
  document.getElementById('dialogClose').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });

  const menuToggle = document.getElementById('menuToggle');
  const mainNav = document.getElementById('mainNav');
  menuToggle.addEventListener('click', () => {
    const open = mainNav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  });
  mainNav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    mainNav.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
  }));

  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(element => revealObserver.observe(element));

  document.getElementById('currentYear').textContent = new Date().getFullYear();
  renderProjects();
})();
