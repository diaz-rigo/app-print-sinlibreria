import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
// import { PrintResult, PrintService } from './print.service';
import { CommonModule } from '@angular/common';
// import { QzTrayService } from './qz-tray.service';
import { FormsModule } from '@angular/forms';
import { PrintJob, PrintService } from './print.service';
import { HttpClientModule } from '@angular/common/http';

@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule, HttpClientModule],
  templateUrl: './app.html',
  styleUrl: './app.css', providers: [PrintService]
})
export class App {
  // Basic settings
  printer = 'Generic / Text Only';
  text = 'Ticket demo\nProducto A $10\nTOTAL $10\n';
  response: any;
  
  // Advanced settings
  advancedSettings = false;
  printType: 'text' | 'escpos' = 'text';
  pageWidth = 80;
  fontSize = 12;
  alignment: 'left' | 'center' | 'right' = 'left';
  bold = false;
  cutType: 'full' | 'partial' = 'full';
  feedLines = 3;

  constructor(private ps: PrintService) { }

  sendBasic() {
    this.ps.printText(this.printer, this.text).subscribe({
      next: (r) => {
        this.response = r;
        console.log('Print job created:', r);
      },
      error: (e) => {
        this.response = e;
        console.error('Print error:', e);
      }
    });
  }

  sendAdvanced() {
    const job: PrintJob = {
      printerName: this.printer,
      payload: this.text,
      type: this.printType,
      cutType: this.cutType,
      feedLines: this.feedLines,
      pageWidth: this.pageWidth,
      fontSize: this.fontSize,
      align: this.alignment,
      bold: this.bold,
      fontName: 'Courier New'
    };

    this.ps.crearJob(job).subscribe({
      next: (r) => {
        this.response = r;
        console.log('Advanced print job created:', r);
      },
      error: (e) => {
        this.response = e;
        console.error('Advanced print error:', e);
      }
    });
  }

  send() {
    if (this.advancedSettings) {
      this.sendAdvanced();
    } else {
      this.sendBasic();
    }
  }

  // Template methods for common formats
  printReceipt() {
    const receipt = `
      ${this.centerText('MI TIENDA')}
      ${this.centerText('====================')}
      Producto A      $10.00
      Producto B      $15.50
      Producto C       $8.25
      ${this.centerText('---------------------')}
      TOTAL          $33.75
      ${this.centerText('====================')}
      ${this.centerText('¡Gracias por su compra!')}
    `;

    this.text = receipt;
    this.alignment = 'left';
    this.sendAdvanced();
  }

  printLabel() {
    const label = `
      ${this.centerText('ETIQUETA DE ENVÍO')}
      ${this.centerText('================')}
      Cliente: Juan Pérez
      Dirección: Calle 123
      Ciudad: México
      ${this.centerText('================')}
    `;

    this.text = label;
    this.alignment = 'center';
    this.bold = true;
    this.sendAdvanced();
  }

  private centerText(text: string): string {
    const lines = text.split('\n');
    return lines.map(line => line.trim()).join('\n');
  }
}