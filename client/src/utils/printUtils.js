// Print and PDF utilities for generating reports

export const downloadPDF = (filename, element) => {
  const html2pdf = window.html2pdf;
  
  if (!html2pdf) {
    console.error('html2pdf library not loaded');
    return;
  }

  const options = {
    margin: 10,
    filename: `${filename}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true },
    jsPDF: { orientation: 'landscape', unit: 'mm', format: 'a4' },
  };

  html2pdf().set(options).from(element).save();
};

export const printContent = (element) => {
  const printWindow = window.open('', '', 'height=600,width=800');
  printWindow.document.write('<html><head><title>Print Report</title>');
  printWindow.document.write(`<style>
    body { font-family: Arial, sans-serif; margin: 20px; }
    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
    th { background-color: #4CAF50; color: white; }
    tr:nth-child(even) { background-color: #f2f2f2; }
    .status-badge { padding: 4px 8px; border-radius: 4px; }
    .bg-green-100 { background-color: #c8e6c9; }
    .bg-yellow-100 { background-color: #fff9c4; }
    .bg-red-100 { background-color: #ffcdd2; }
    .bg-blue-100 { background-color: #bbdefb; }
    .chart-container { margin: 20px 0; }
    h1, h2 { color: #333; }
    .header-info { margin: 20px 0; }
  </style>`);
  printWindow.document.write('</head><body>');
  printWindow.document.write(element.innerHTML);
  printWindow.document.write('</body></html>');
  printWindow.document.close();
  printWindow.print();
};

export const generateTableHTML = (data, columns, title = '', filters = {}) => {
  let html = `
    <div style="font-family: Arial, sans-serif; padding: 20px;">
      <h2 style="color: #333; text-align: center;">${title}</h2>
  `;

  if (Object.keys(filters).length > 0) {
    html += `<div style="margin: 10px 0; padding: 10px; background-color: #f5f5f5; border-radius: 4px;">
      <strong>Filters Applied:</strong><br/>`;
    Object.entries(filters).forEach(([key, value]) => {
      if (value) {
        html += `${key}: ${value}<br/>`;
      }
    });
    html += `</div>`;
  }

  html += `
    <p style="text-align: right; color: #666; font-size: 12px;">
      Generated on: ${new Date().toLocaleString()}
    </p>
    <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
      <thead>
        <tr style="background-color: #4CAF50; color: white;">
  `;

  columns.forEach(col => {
    html += `<th style="border: 1px solid #ddd; padding: 8px; text-align: left;">${col}</th>`;
  });

  html += `
        </tr>
      </thead>
      <tbody>
  `;

  data.forEach((row, idx) => {
    html += `<tr style="background-color: ${idx % 2 === 0 ? '#ffffff' : '#f9f9f9'};">`;
    Object.values(row).forEach(cell => {
      html += `<td style="border: 1px solid #ddd; padding: 8px;">${cell || '-'}</td>`;
    });
    html += `</tr>`;
  });

  html += `
      </tbody>
    </table>
    </div>
  `;

  return html;
};
