import {renderRaceSetup} from './race-setup-ui.js';

// Use the same preparation screen in catalog checks and in the game.
export function renderPlayground(options,tracks,ready=true,step='circuit'){
  return renderRaceSetup(options,tracks,{step,ready});
}
