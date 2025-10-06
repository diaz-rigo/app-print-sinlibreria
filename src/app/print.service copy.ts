import { Injectable } from '@angular/core';

export interface PrintResult {
  success: boolean;
  message: string;
  method?: 'usb' | 'serial' | 'fallback';
  needsPermission?: boolean;
  debugInfo?: any;
}

@Injectable({
  providedIn: 'root'
})
export class PrintService {
  private isAttemptingPrint = false;
  private authorizedUSBDevices: any[] = [];

  constructor() {
    this.initializeAuthorizedDevices();
  }

  private async initializeAuthorizedDevices() {
    if (this.isWebUSBAvailable()) {
      try {
        this.authorizedUSBDevices = await (navigator as any).usb.getDevices();
        console.log('Dispositivos USB autorizados:', this.authorizedUSBDevices.length);
      } catch (error) {
        console.error('Error inicializando dispositivos USB:', error);
      }
    }
  }

  async printReceipt(): Promise<PrintResult> {
    if (this.isAttemptingPrint) {
      return { 
        success: false, 
        message: 'Ya se está intentando imprimir' 
      };
    }

    this.isAttemptingPrint = true;
    const content = this.generateReceiptContent();

    try {
      // 1. Intentar con dispositivos USB ya autorizados
      if (this.isWebUSBAvailable() && this.authorizedUSBDevices.length > 0) {
        const usbResult = await this.tryAuthorizedUSBPrint(content);
        if (usbResult.success) {
          this.isAttemptingPrint = false;
          return usbResult;
        }
      }

      // 2. Si no hay dispositivos autorizados, solicitar permisos
      this.isAttemptingPrint = false;
      return {
        success: false,
        message: 'No se encontraron impresoras autorizadas. Haga clic en "Autorizar Impresora USB".',
        needsPermission: true,
        debugInfo: {
          authorizedDevices: this.authorizedUSBDevices.length,
          webUSBAvailable: this.isWebUSBAvailable()
        }
      };

    } catch (error) {
      this.isAttemptingPrint = false;
      console.error('Error en impresión:', error);
      return {
        success: false,
        message: 'Error al imprimir: ' + (error instanceof Error ? error.message : 'Error desconocido'),
        debugInfo: { error: error instanceof Error ? error.message : error }
      };
    }
  }

  async requestUSBPrinterPermission(): Promise<PrintResult> {
    if (!this.isWebUSBAvailable()) {
      return { 
        success: false, 
        message: 'WebUSB no está disponible en este navegador. Use Chrome, Edge u Opera.' 
      };
    }

    let device: any = null;
    
    try {
      console.log('Solicitando permiso USB...');
      
      // Filtrar específicamente por impresoras
      const filters = [
        { classCode: 0x07, subclassCode: 0x01 }, // Impresora
        { classCode: 0x07 }, // Clase impresora
        { classCode: 0xFF }, // Clase vendor específica
        { vendorId: 0x0483 }, // STMicroelectronics
        { vendorId: 0x0416 }, // WinChipHead
        { vendorId: 0x067B }, // Prolific
        { vendorId: 0x0557 }, // ATEN
        { vendorId: 0x1A86 }, // QinHeng
        {} // Cualquier dispositivo como fallback
      ];

      device = await (navigator as any).usb.requestDevice({ 
        filters: filters.filter(f => Object.keys(f).length > 0)
      });
      
      const deviceInfo = {
        vendorId: device.vendorId,
        productId: device.productId,
        productName: device.productName,
        manufacturerName: device.manufacturerName,
        serialNumber: device.serialNumber
      };

      console.log('Dispositivo USB seleccionado:', deviceInfo);

      // Probar el dispositivo
      const testResult = await this.testUSBDevice(device);
      
      if (testResult.success) {
        // Actualizar lista de dispositivos autorizados
        await this.initializeAuthorizedDevices();
        return { 
          success: true, 
          message: `Impresora autorizada exitosamente: ${device.productName || `USB ${device.vendorId.toString(16)}:${device.productId.toString(16)}`}`,
          debugInfo: deviceInfo
        };
      } else {
        return {
          ...testResult,
          debugInfo: deviceInfo
        };
      }
      
    } catch (error) {
      console.error('Error en solicitud de permiso:', error);
      
      if (error instanceof Error && error.name === 'NotFoundError') {
        return { 
          success: false, 
          message: 'No se seleccionó ningún dispositivo' 
        };
      }
      
      return { 
        success: false, 
        message: 'Error al solicitar permiso USB: ' + (error instanceof Error ? error.message : 'Error desconocido'),
        debugInfo: { error: error instanceof Error ? error.stack : error }
      };
    }
  }

  async testUSBDeviceByIndex(index: number): Promise<PrintResult> {
    if (!this.isWebUSBAvailable() || index >= this.authorizedUSBDevices.length) {
      return { 
        success: false, 
        message: 'Dispositivo no disponible' 
      };
    }

    const device = this.authorizedUSBDevices[index];
    return await this.testUSBDevice(device);
  }

  private async testUSBDevice(device: any): Promise<PrintResult> {
    let isDeviceOpen = false;
    let isInterfaceClaimed = false;
    let interfaceInfo: any = null;
    
    try {
      console.log('Probando dispositivo USB...');
      
      // Cerrar si ya está abierto
      if (device.opened) {
        await device.close();
        await this.delay(100);
      }

      // Abrir dispositivo
      await device.open();
      isDeviceOpen = true;

      // Seleccionar configuración
      if (device.configurations.length > 0) {
        try {
          await device.selectConfiguration(1);
          console.log('Configuración seleccionada');
        } catch (configError) {
          console.warn('No se pudo seleccionar configuración:', configError);
        }
      }

      // Encontrar y reclamar interfaz
      interfaceInfo = this.findUSBInterface(device);
      if (!interfaceInfo) {
        throw new Error('No se encontró interfaz de impresión adecuada');
      }

      await device.claimInterface(interfaceInfo.interfaceNumber);
      isInterfaceClaimed = true;
      console.log(`Interface ${interfaceInfo.interfaceNumber} reclamada`);

      // Enviar comando de inicialización ESC/POS
      const initCommand = new Uint8Array([0x1B, 0x40]); // Initialize
      await device.transferOut(interfaceInfo.endpointNumber, initCommand);
      await this.delay(100);

      // Liberar interface
      await device.releaseInterface(interfaceInfo.interfaceNumber);
      isInterfaceClaimed = false;

      // Cerrar dispositivo
      await device.close();
      isDeviceOpen = false;

      return { 
        success: true, 
        message: 'Dispositivo probado exitosamente' 
      };

    } catch (error) {
      console.error('Error probando dispositivo USB:', error);
      
      // Limpieza segura
      try {
        if (isInterfaceClaimed && interfaceInfo) {
          await device.releaseInterface(interfaceInfo.interfaceNumber);
        }
        if (isDeviceOpen && device.opened) {
          await device.close();
        }
      } catch (cleanupError) {
        console.warn('Error en limpieza:', cleanupError);
      }
      
      return { 
        success: false, 
        message: 'Error probando dispositivo: ' + (error instanceof Error ? error.message : 'Error desconocido'),
        debugInfo: { 
          error: error instanceof Error ? error.stack : error,
          deviceInfo: device ? {
            vendorId: device.vendorId,
            productId: device.productId,
            productName: device.productName
          } : null
        }
      };
    }
  }

  private async tryAuthorizedUSBPrint(content: string): Promise<PrintResult> {
    console.log('Intentando impresión con dispositivos USB autorizados:', this.authorizedUSBDevices.length);

    for (let i = 0; i < this.authorizedUSBDevices.length; i++) {
      const device = this.authorizedUSBDevices[i];
      try {
        console.log(`Probando dispositivo ${i + 1}/${this.authorizedUSBDevices.length}`);
        const result = await this.printWithUSBDevice(device, content);
        if (result.success) {
          return result;
        }
      } catch (error) {
        console.warn(`Falló impresión en dispositivo ${i + 1}:`, error);
      }
    }

    return { 
      success: false, 
      message: 'Todos los dispositivos USB autorizados fallaron',
      needsPermission: true 
    };
  }

  private async printWithUSBDevice(device: any, content: string): Promise<PrintResult> {
    let isDeviceOpen = false;
    let isInterfaceClaimed = false;
    let interfaceInfo: any = null;
    
    try {
      console.log('Conectando con dispositivo USB:', {
        vendorId: device.vendorId,
        productId: device.productId,
        productName: device.productName
      });

      // Cerrar si ya está abierto
      if (device.opened) {
        await device.close();
        await this.delay(200);
      }

      // Abrir dispositivo
      await device.open();
      isDeviceOpen = true;

      // Configurar
      if (device.configurations.length > 0) {
        try {
          await device.selectConfiguration(1);
        } catch (configError) {
          console.warn('Configuración no disponible:', configError);
        }
      }

      // Encontrar interfaz
      interfaceInfo = this.findUSBInterface(device);
      if (!interfaceInfo) {
        throw new Error('Interfaz de impresión no encontrada');
      }

      // Reclamar interfaz
      await device.claimInterface(interfaceInfo.interfaceNumber);
      isInterfaceClaimed = true;

      // Preparar datos ESC/POS
      const escPosContent = this.addESCPosCommands(content);
      const encoder = new TextEncoder();
      const data = encoder.encode(escPosContent);

      console.log(`Enviando ${data.length} bytes...`);
      
      // Enviar en chunks
      const CHUNK_SIZE = 64;
      for (let i = 0; i < data.length; i += CHUNK_SIZE) {
        const chunk = data.slice(i, i + CHUNK_SIZE);
        await device.transferOut(interfaceInfo.endpointNumber, chunk);
        await this.delay(10);
      }

      // Corte de papel
      const cutCommand = new Uint8Array([0x1D, 0x56, 0x41, 0x00]); // Paper cut
      await device.transferOut(interfaceInfo.endpointNumber, cutCommand);

      // Liberar recursos
      await device.releaseInterface(interfaceInfo.interfaceNumber);
      isInterfaceClaimed = false;
      await device.close();
      isDeviceOpen = false;

      return { 
        success: true, 
        message: 'Impresión USB exitosa', 
        method: 'usb' 
      };

    } catch (error) {
      console.error('Error en impresión USB:', error);
      
      // Limpieza exhaustiva
      try {
        if (isInterfaceClaimed && interfaceInfo) {
          await device.releaseInterface(interfaceInfo.interfaceNumber);
        }
        if (isDeviceOpen && device.opened) {
          await device.close();
        }
      } catch (cleanupError) {
        console.warn('Error en limpieza:', cleanupError);
      }
      
      throw error;
    }
  }

  private findUSBInterface(device: any): { interfaceNumber: number; endpointNumber: number } | null {
    if (!device.configuration?.interfaces) {
      return null;
    }

    for (const iface of device.configuration.interfaces) {
      for (const alternate of iface.alternates) {
        // Buscar por clase de impresora (0x07)
        if (alternate.interfaceClass === 0x07) {
          for (const endpoint of alternate.endpoints) {
            if (endpoint.direction === 'out' && endpoint.type === 'bulk') {
              return {
                interfaceNumber: iface.interfaceNumber,
                endpointNumber: endpoint.endpointNumber
              };
            }
          }
        }
        
        // Buscar cualquier endpoint bulk de salida
        for (const endpoint of alternate.endpoints) {
          if (endpoint.direction === 'out' && endpoint.type === 'bulk') {
            return {
              interfaceNumber: iface.interfaceNumber,
              endpointNumber: endpoint.endpointNumber
            };
          }
        }
      }
    }
    
    return null;
  }

  private addESCPosCommands(content: string): string {
    // Comandos ESC/POS
    const commands = [
      '\x1B\x40', // Initialize printer
      '\x1B\x21\x00', // Character font A (normal)
      content,
      '\n\n\n', // Feed paper
      '\x1B\x69' // Partial cut
    ];
    
    return commands.join('');
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private generateReceiptContent(): string {
    return `
    TIENDA EJEMPLO
   Dirección: Calle Principal #123
   Tel: (555) 123-4567
--------------------------------
Fecha: ${new Date().toLocaleString()}
Cajero: SISTEMA
Ticket: #001
--------------------------------
DESCRIPCIÓN       CANT  PRECIO  TOTAL
Producto 1         1    $50.00  $50.00
Producto 2         2    $30.00  $60.00
Servicio 1         1    $25.00  $25.00
--------------------------------
SUBTOTAL:                 $135.00
IVA (16%):                $21.60
TOTAL:                    $156.60
--------------------------------
¡GRACIAS POR SU COMPRA!
*** Recibo de ejemplo ***
`;
  }

  isWebUSBAvailable(): boolean {
    return !!(navigator as any).usb;
  }

  async checkUSBStatus(): Promise<{ hasPermission: boolean; devices: any[] }> {
    if (!this.isWebUSBAvailable()) {
      return { hasPermission: false, devices: [] };
    }

    try {
      const devices = await (navigator as any).usb.getDevices();
      return { hasPermission: devices.length > 0, devices };
    } catch (error) {
      return { hasPermission: false, devices: [] };
    }
  }
}