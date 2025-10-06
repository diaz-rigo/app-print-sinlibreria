// import { HttpClient, HttpHeaders } from '@angular/common/http';
// import { Injectable } from '@angular/core';

// @Injectable({providedIn:'root'})
// export class PrintService {

//   private server = 'https://agent-3ge0.onrender.com';
//   private apiKey = 'secret-api-key'; 

//   constructor(private http: HttpClient){}

//   crearJob(printerName: string, texto: string) {
//     const body = { 
//       printerName, 
//       payload: texto, 
//       type: 'text', 
//       encoding: 'utf8', 
//       cutType: 'full', 
//       feedLines: 3 
//     };
    
//     const headers = new HttpHeaders({
//       'X-API-Key': this.apiKey, 
//       'Content-Type': 'application/json'
//     });
    
//     return this.http.post(`${this.server}/api/print/jobs`, body, { headers });
//   }
// }
// print.service.ts
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface PrintJob {
  printerName: string;
  payload: string;
  type?: 'text' | 'escpos' | 'raw' | 'base64' | 'hex';
  encoding?: string;
  cutType?: 'full' | 'partial';
  feedLines?: number;
  // Advanced options
  pageWidth?: number;
  pageHeight?: number;
  marginLeft?: number;
  marginTop?: number;
  fontSize?: number;
  fontName?: string;
  bold?: boolean;
  align?: 'left' | 'center' | 'right';
  characterSet?: string;
  // Thermal printer specific
  density?: number;
  speed?: number;
  invert?: boolean;
  // Barcode/QR
  barcode?: {
    type: string;
    data: string;
    width?: number;
    height?: number;
    position?: 'below' | 'above';
  };
  qrCode?: {
    data: string;
    size?: number;
    correction?: 'L' | 'M' | 'Q' | 'H';
  };
}

export interface PrintJobResponse {
  success: boolean;
  jobId: string;
  job?: any;
}

@Injectable({ providedIn: 'root' })
export class PrintService {
  private server = 'https://agent-3ge0.onrender.com';
  private apiKey = 'secret-api-key';

  constructor(private http: HttpClient) {}

  crearJob(job: PrintJob): Observable<PrintJobResponse> {
    const headers = new HttpHeaders({
      'X-API-Key': this.apiKey,
      'Content-Type': 'application/json'
    });

    return this.http.post<PrintJobResponse>(
      `${this.server}/api/print/jobs`, 
      job, 
      { headers }
    );
  }

  // Helper method for simple text printing
  printText(printerName: string, text: string, options?: any): Observable<PrintJobResponse> {
    const job: PrintJob = {
      printerName,
      payload: text,
      type: 'text',
      encoding: 'utf8',
      cutType: 'full',
      feedLines: 3,
      ...options
    };

    return this.crearJob(job);
  }

  // Method for thermal printer with ESC/POS
  printThermal(printerName: string, text: string, options?: any): Observable<PrintJobResponse> {
    const job: PrintJob = {
      printerName,
      payload: text,
      type: 'escpos',
      cutType: 'full',
      feedLines: 3,
      pageWidth: 48,
      fontSize: 2,
      fontName: 'Courier New',
      align: 'left',
      ...options
    };

    return this.crearJob(job);
  }

  getJobStatus(jobId: string): Observable<any> {
    return this.http.get(`${this.server}/api/print/jobs/${jobId}`);
  }
}