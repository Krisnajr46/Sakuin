/* Modul khusus render grafik SVG: Donut ring chart dan Cashflow grouped bar chart */
(function (global) {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  function renderDonutSvg(container, items, grandTotal, centerLabel, subLabel, size) {
    const { formatRupiah } = global.SakuinUtils;
    container.innerHTML = "";
    const svgSize = size || 220;
    const strokeWidth = size && size >= 240 ? 22 : 18;
    const radius = (svgSize - strokeWidth) / 2 - 4;
    const cx = svgSize / 2;
    const cy = svgSize / 2;
    const circumference = 2 * Math.PI * radius;

    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${svgSize} ${svgSize}`);
    svg.setAttribute("class", "donut-svg");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", `${centerLabel} ${formatRupiah(grandTotal)}`);

    const track = document.createElementNS(SVG_NS, "circle");
    track.setAttribute("cx", String(cx));
    track.setAttribute("cy", String(cy));
    track.setAttribute("r", String(radius));
    track.setAttribute("stroke-width", String(strokeWidth));
    track.setAttribute("class", "donut-track");
    svg.appendChild(track);

    if (grandTotal > 0 && items.length > 0) {
      const gap = items.length > 1 ? 4 : 0;
      let offset = 0;

      for (const item of items) {
        const fraction = item.amount / grandTotal;
        const arcLength = Math.max(0, fraction * circumference - gap);
        const seg = document.createElementNS(SVG_NS, "circle");
        seg.setAttribute("cx", String(cx));
        seg.setAttribute("cy", String(cy));
        seg.setAttribute("r", String(radius));
        seg.setAttribute("stroke", item.color.stroke);
        seg.setAttribute("stroke-width", String(strokeWidth));
        seg.setAttribute("stroke-dasharray", `${arcLength} ${circumference}`);
        seg.setAttribute("stroke-dashoffset", String(-offset));
        seg.setAttribute("transform", `rotate(-90 ${cx} ${cy})`);
        seg.setAttribute("class", "donut-segment");
        const title = document.createElementNS(SVG_NS, "title");
        title.textContent = `${item.category}: ${formatRupiah(item.amount)} (${item.percent}%)`;
        seg.appendChild(title);
        svg.appendChild(seg);
        offset += fraction * circumference;
      }
    }

    const centerDiv = document.createElement("div");
    centerDiv.className = "donut-center";

    const lbl = document.createElement("span");
    lbl.className = "donut-center-label";
    lbl.textContent = centerLabel;

    const totalEl = document.createElement("span");
    totalEl.className = "donut-center-total tabular-nums";
    totalEl.textContent = formatRupiah(grandTotal);

    centerDiv.append(lbl, totalEl);
    if (subLabel) {
      const subEl = document.createElement("span");
      subEl.className = "donut-center-sub";
      subEl.textContent = subLabel;
      centerDiv.appendChild(subEl);
    }

    container.append(svg, centerDiv);
  }

  function renderCashflowBarChart(container, cashflow) {
    const { formatRupiah, formatCompactRupiah } = global.SakuinUtils;
    container.innerHTML = "";
    const width = 460;
    const height = 220;
    const padLeft = 66;
    const padRight = 14;
    const padTop = 18;
    const padBottom = 34;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.setAttribute("class", "cashflow-svg");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Grafik perbandingan pengeluaran dan pemasukan mingguan");

    const ticks = [0, 0.25, 0.5, 0.75, 1];
    for (const ratio of ticks) {
      const y = padTop + plotH * (1 - ratio);
      const line = document.createElementNS(SVG_NS, "line");
      line.setAttribute("x1", String(padLeft));
      line.setAttribute("x2", String(width - padRight));
      line.setAttribute("y1", String(y));
      line.setAttribute("y2", String(y));
      line.setAttribute("class", ratio === 0 ? "cf-baseline" : "cf-gridline");
      svg.appendChild(line);

      const label = document.createElementNS(SVG_NS, "text");
      label.setAttribute("x", String(padLeft - 10));
      label.setAttribute("y", String(y + 4));
      label.setAttribute("text-anchor", "end");
      label.setAttribute("class", "cf-axis-text tabular-nums");
      label.textContent = formatCompactRupiah(cashflow.maxVal * ratio);
      svg.appendChild(label);
    }

    const groupW = plotW / cashflow.buckets.length;
    const barW = Math.min(18, Math.max(10, groupW * 0.24));
    const barGap = 5;

    cashflow.buckets.forEach((bucket, idx) => {
      const cx = padLeft + groupW * idx + groupW / 2;
      const expH = cashflow.maxVal > 0 ? (bucket.expense / cashflow.maxVal) * plotH : 0;
      const incH = cashflow.maxVal > 0 ? (bucket.income / cashflow.maxVal) * plotH : 0;

      if (expH > 0) {
        const expRect = document.createElementNS(SVG_NS, "rect");
        expRect.setAttribute("x", String(cx - barW - barGap / 2));
        expRect.setAttribute("y", String(padTop + plotH - expH));
        expRect.setAttribute("width", String(barW));
        expRect.setAttribute("height", String(Math.max(3, expH)));
        expRect.setAttribute("rx", "3");
        expRect.setAttribute("class", "cf-bar-expense");
        const t = document.createElementNS(SVG_NS, "title");
        t.textContent = `Tgl ${bucket.label} Pengeluaran: ${formatRupiah(bucket.expense)}`;
        expRect.appendChild(t);
        svg.appendChild(expRect);
      }

      if (incH > 0) {
        const incRect = document.createElementNS(SVG_NS, "rect");
        incRect.setAttribute("x", String(cx + barGap / 2));
        incRect.setAttribute("y", String(padTop + plotH - incH));
        incRect.setAttribute("width", String(barW));
        incRect.setAttribute("height", String(Math.max(3, incH)));
        incRect.setAttribute("rx", "3");
        incRect.setAttribute("class", "cf-bar-income");
        const t = document.createElementNS(SVG_NS, "title");
        t.textContent = `Tgl ${bucket.label} Pemasukan: ${formatRupiah(bucket.income)}`;
        incRect.appendChild(t);
        svg.appendChild(incRect);
      }

      const xLbl = document.createElementNS(SVG_NS, "text");
      xLbl.setAttribute("x", String(cx));
      xLbl.setAttribute("y", String(height - 10));
      xLbl.setAttribute("text-anchor", "middle");
      xLbl.setAttribute("class", "cf-axis-text");
      xLbl.textContent = bucket.label;
      svg.appendChild(xLbl);
    });

    container.appendChild(svg);
  }

  global.SakuinCharts = {
    renderDonutSvg,
    renderCashflowBarChart
  };
})(typeof window !== "undefined" ? window : globalThis);
