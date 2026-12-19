/** An asynchronous preparation may finish after the player has left the app.
 * Returning to the foreground does not revive an interrupted launch request. */
export class ForegroundLaunchGuard {
  constructor(isHidden) { this.isHidden = isHidden; this.revision = 0; }
  capture() { return { revision: this.revision, visible: !this.isHidden() }; }
  interrupt() { this.revision++; }
  mayStart(ticket) {
    return ticket?.visible === true && ticket.revision === this.revision && !this.isHidden();
  }
}
