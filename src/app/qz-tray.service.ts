// // src/app/services/electron-print.service.ts
// import { Injectable } from '@angular/core';

// declare global {
//   interface Window {
//     electronAPI: any;
//   }
// }

// @Injectable({
//   providedIn: 'root'
// })
// export class ElectronPrintService {
//   private isElectron = !!(window && window.electronAPI);

//   constructor() { 
//     if (this.isElectron) {
//       console.log('✅ Ejecutando en Electron');
//     } else {
//       console.warn('⚠️ No se detectó Electron, ejecutando en navegador');
//     }
//   }

//   async printTicket(ticketData: any): Promise<{success: boolean, error?: string}> {
//     if (!this.isElectron) {
//       return { success: false, error: 'No está en aplicación Electron' };
//     }

//     try {
//       const result = await window.electronAPI.printTicket(ticketData);
//       return result;
//     } catch (error: any) {
//       return { success: false, error: error.message };
//     }
//   }

//   async getAvailablePrinters(): Promise<string[]> {
//     if (!this.isElectron) {
//       return [];
//     }

//     try {
//       const result = await window.electronAPI.getPrinters();
//       return result.success ? result.printers : [];
//     } catch (error) {
//       return [];
//     }
//   }

//   async showPrintDialog(message: string): Promise<void> {
//     if (this.isElectron) {
//       await window.electronAPI.showPrintDialog({ message });
//     } else {
//       alert(message);
//     }
//   }

//   isRunningInElectron(): boolean {
//     return this.isElectron;
//   }
// }