/* Packed footer accordion.
   Explore, Popular categories, Employers & CV and Trust & legal stay packed
   under their headings. Clicking a heading rolls its links down; opening one
   closes the others so the footer never becomes long again. */
(function () {
  document.querySelectorAll('.siteFooter .footerGrid').forEach(function (grid, footerIndex) {
    var brand = grid.querySelector(':scope > .footerBrand');
    var columns = Array.prototype.filter.call(grid.children, function (child) {
      return child !== brand && child.querySelector(':scope > h3');
    });
    if (!brand || !columns.length) return;

    var accordion = document.createElement('div');
    accordion.className = 'footerAccordion';
    grid.insertBefore(accordion, columns[0]);

    columns.forEach(function (column, columnIndex) {
      var heading = column.querySelector(':scope > h3');
      var label = heading.textContent.trim();
      var panelId = 'footer-panel-' + footerIndex + '-' + columnIndex;
      var buttonId = 'footer-button-' + footerIndex + '-' + columnIndex;
      var panel = document.createElement('div');
      var inner = document.createElement('div');
      var button = document.createElement('button');
      var title = document.createElement('span');
      var chevron = document.createElement('span');

      column.classList.add('footerAccordionItem');
      panel.className = 'footerAccordionPanel';
      panel.id = panelId;
      panel.setAttribute('role', 'region');
      panel.setAttribute('aria-labelledby', buttonId);
      inner.className = 'footerAccordionPanelInner';

      Array.prototype.slice.call(column.children).forEach(function (child) {
        if (child !== heading) inner.appendChild(child);
      });
      panel.appendChild(inner);

      button.type = 'button';
      button.id = buttonId;
      button.className = 'footerAccordionButton';
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-controls', panelId);
      title.textContent = label;
      chevron.className = 'footerAccordionChevron';
      chevron.setAttribute('aria-hidden', 'true');
      chevron.textContent = '⌄';
      button.appendChild(title);
      button.appendChild(chevron);
      heading.textContent = '';
      heading.appendChild(button);
      column.appendChild(panel);
      accordion.appendChild(column);

      button.addEventListener('click', function () {
        var willOpen = !column.classList.contains('isOpen');
        accordion.querySelectorAll('.footerAccordionItem.isOpen').forEach(function (openItem) {
          openItem.classList.remove('isOpen');
          openItem.querySelector('.footerAccordionButton').setAttribute('aria-expanded', 'false');
        });
        if (willOpen) {
          column.classList.add('isOpen');
          button.setAttribute('aria-expanded', 'true');
        }
      });
    });

    /* Report stays visible and direct, never hidden inside the accordion. */
    if (!brand.querySelector('.footerReportDirect')) {
      var report = document.createElement('a');
      report.className = 'footerReportDirect';
      report.href = '/scam-checker#report';
      report.setAttribute('data-report-link', '');
      report.textContent = '🚩 Report a scam';
      brand.appendChild(report);
    }

    grid.closest('.siteFooter').classList.add('footerAccordionReady');
  });
})();
