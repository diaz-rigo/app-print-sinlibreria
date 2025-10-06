import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
// import { PrintResult, PrintService } from './print.service';
import { CommonModule } from '@angular/common';
// import { QzTrayService } from './qz-tray.service';
import { FormsModule } from '@angular/forms';
import { PrintService } from './print.service';
import { HttpClientModule } from '@angular/common/http';

@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule, HttpClientModule],
  templateUrl: './app.html',
  styleUrl: './app.css', providers: [PrintService]
})
export class App {
  printer = 'Generic / Text Only';
  text = 'Ticket demo\nProducto A $10\nTOTAL $10\n';
  response: any;

  constructor(private ps: PrintService) { }

  send() {
    this.ps.crearJob(this.printer, this.text).subscribe(r => this.response = r, e => this.response = e);
  }
}