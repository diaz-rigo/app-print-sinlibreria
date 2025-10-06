export {}; // convierte el archivo en un módulo y evita colisiones globales

declare global {
  interface USBDevice {
    open(): Promise<void>;
    close(): Promise<void>;
    selectConfiguration(configurationValue: number): Promise<void>;
    claimInterface(interfaceNumber: number): Promise<void>;
    transferOut(endpointNumber: number, data: BufferSource): Promise<void>;
    // Añade más métodos/propiedades si los usas
  }

  interface USB {
    getDevices(): USBDevice[] | PromiseLike<USBDevice[]>;
    requestDevice(options?: { filters?: any[]; }): Promise<USBDevice>;
    // otros miembros si los necesitas
  }

  interface SerialPort {
    open(options?: { baudRate?: number; [k: string]: any }): Promise<void>;
    close(): Promise<void>;
    readable?: ReadableStream<Uint8Array>;
    writable?: WritableStream<Uint8Array> & { getWriter(): any };
    // ajusta según lo que uses
  }

  interface Serial {
    requestPort(): Promise<SerialPort>;
    // otros miembros si los necesitas
  }

  interface Navigator {
    usb?: USB;
    serial?: Serial;
  }
}

if ((navigator as any).usb) {
  await this.printWithWebUSB(content);
} else if ((navigator as any).serial) {
  await this.printWithWebSerial(content);
}
