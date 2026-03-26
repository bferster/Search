/**
 * Optimized Grid Rendering with Virtualization
 */

class VirtualGrid {
  constructor(containerId, headerId, bodyId, labelId, options = {}) {
    this.container = document.getElementById(containerId);
    this.header = document.getElementById(headerId);
    this.body = document.getElementById(bodyId);
    this.label = document.getElementById(labelId);
    this.options = {
      rowHeight: 32,
      ...options
    };
    
    this.data = [];
    this.headers = [];
    this.startIndex = 0;
    this.sortState = { field: null, direction: 1 };
    this.columnWidths = [];
    
    this.container.addEventListener('scroll', () => this.onScroll());
    window.addEventListener('resize', () => this.updateViewport());
  }

  setData(headers, data, labelText = null, widths = null) {
    this.headers = headers;
    this.data = data;
    if (labelText) this.labelText = labelText;
    
    // Reset scroll positions
    this.container.scrollTop = 0;
    this.container.scrollLeft = 0;
    this.startIndex = 0;
    
    this.updateLabel();
    
    if (widths) {
      this.columnWidths = widths;
      this.renderHeader(false);
      this.updateViewport();
    } else {
      // First render header to determine widths
      this.renderHeader(true); 
      
      // Use timeout to allow browser to calculate widths
      setTimeout(() => {
        this.measureWidths();
        this.renderHeader(false);
        this.updateViewport();
      }, 0);
    }
  }

  setColumnWidths(widths) {
    this.columnWidths = widths;
    this.renderHeader();
    this.renderBody();
  }

  updateLabel() {
    if (this.label) {
      const baseText = this.labelText || this.label.textContent.split('(')[0].trim();
      this.label.textContent = `${baseText} (${this.data.length} rows)`;
    }
  }

  measureWidths() {
    const ths = this.header.querySelectorAll('th');
    this.columnWidths = Array.from(ths).map(th => th.offsetWidth);
  }

  renderHeader(isMeasuring = false) {
    this.header.innerHTML = '';
    const tr = document.createElement('tr');
    this.headers.forEach((h, i) => {
      const th = document.createElement('th');
      
      const textSpan = document.createElement('span');
      textSpan.textContent = h;
      th.appendChild(textSpan);

      if (!isMeasuring && this.sortState.field === h) {
        const indicator = document.createElement('span');
        indicator.textContent = this.sortState.direction === 1 ? ' ▲' : ' ▼';
        indicator.style.fontSize = '0.7rem';
        th.appendChild(indicator);
      }

      if (!isMeasuring && this.columnWidths[i]) {
        th.style.width = `${this.columnWidths[i]}px`;
        th.style.minWidth = `${this.columnWidths[i]}px`;
      }
      
      th.style.whiteSpace = 'nowrap';
      
      const resizer = document.createElement('div');
      resizer.className = 'resizer';
      resizer.addEventListener('mousedown', (e) => this.initResize(e, th, i));
      th.appendChild(resizer);
      
      th.onclick = (e) => {
        if (e.target.className === 'resizer') return;
        this.toggleSort(h);
      };
      tr.appendChild(th);
    });
    this.header.appendChild(tr);
  }

  toggleSort(field) {
    if (this.sortState.field === field) {
      this.sortState.direction *= -1;
    } else {
      this.sortState.field = field;
      this.sortState.direction = 1;
    }
    this.options.onSort?.(field, this.sortState.direction);
    this.renderHeader();
  }

  initResize(e, th, index) {
    e.preventDefault();
    const startX = e.pageX;
    const startWidth = th.offsetWidth;
    
    const onMouseMove = (moveEvent) => {
      const newWidth = startWidth + (moveEvent.pageX - startX);
      this.columnWidths[index] = newWidth;
      th.style.width = `${newWidth}px`;
      th.style.minWidth = `${newWidth}px`;
      this.renderBody(); 
    };
    
    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
    
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }

  updateViewport() {
    const containerHeight = this.container.clientHeight;
    this.rowsPerPage = Math.ceil(containerHeight / this.options.rowHeight) + 5;
    this.renderBody();
  }

  onScroll() {
    const scrollTop = this.container.scrollTop;
    const newStartIndex = Math.floor(scrollTop / this.options.rowHeight);
    
    if (newStartIndex !== this.startIndex) {
      this.startIndex = newStartIndex;
      this.renderBody();
    }
  }

  renderBody() {
    const totalHeight = this.data.length * this.options.rowHeight;
    this.body.innerHTML = '';
    
    const spacerTop = document.createElement('tr');
    spacerTop.style.height = `${this.startIndex * this.options.rowHeight}px`;
    this.body.appendChild(spacerTop);
    
    const endIndex = Math.min(this.startIndex + this.rowsPerPage, this.data.length);
    const visibleData = this.data.slice(this.startIndex, endIndex);
    
    visibleData.forEach(row => {
      const tr = document.createElement('tr');
      tr.style.height = `${this.options.rowHeight}px`;
      row.forEach((val, i) => {
        const td = document.createElement('td');
        td.textContent = val;
        if (this.columnWidths[i]) {
          td.style.width = `${this.columnWidths[i]}px`;
          td.style.minWidth = `${this.columnWidths[i]}px`;
        }
        tr.appendChild(td);
      });
      this.body.appendChild(tr);
    });
    
    const spacerBottom = document.createElement('tr');
    spacerBottom.style.height = `${Math.max(0, totalHeight - (endIndex * this.options.rowHeight))}px`;
    this.body.appendChild(spacerBottom);
  }
}
