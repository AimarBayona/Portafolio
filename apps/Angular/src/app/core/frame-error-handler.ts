import { ErrorHandler, Injectable, inject } from '@angular/core';
import { HostBridge } from './host-bridge.service';

/** ErrorHandler global: conserva el log en consola y reporta el error al host (FRAME_ERROR). */
@Injectable()
export class FrameErrorHandler implements ErrorHandler {
  private readonly host = inject(HostBridge);

  handleError(error: unknown): void {
    console.error(error);
    this.host.reportError(error, false);
  }
}
