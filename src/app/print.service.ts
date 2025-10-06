import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';

@Injectable({providedIn:'root'})
export class PrintService {

  private server = 'https://agent-3ge0.onrender.com';
  private apiKey = 'mi-token-seguro-que-pegaras-en-panel'; 

  constructor(private http: HttpClient){}

  crearJob(printerName: string, texto: string) {
    const body = { printerName, payload: texto, type: 'text', encoding: 'utf8', cutType: 'full', feedLines: 3 };
    const headers = new HttpHeaders({'API_KEY': this.apiKey, 'Content-Type':'application/json'});
    return this.http.post(`${this.server}/api/print/jobs`, body, { headers });
  }
}
