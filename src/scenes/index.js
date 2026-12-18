import { StreetSewerScene } from './StreetSewerScene.js';
import { PumpStationScene } from './PumpStationScene.js';
import { TreatmentPlantScene } from './TreatmentPlantScene.js';
import { DigesterBiogasScene } from './DigesterBiogasScene.js';
import { FarmLoopScene } from './FarmLoopScene.js';

export function createSceneRegistry(rootScene) {
  const reg = {
    street_sewer: new StreetSewerScene(),
    pump_station: new PumpStationScene(),
    treatment_plant: new TreatmentPlantScene(),
    digester_biogas: new DigesterBiogasScene(),
    farm_loop: new FarmLoopScene()
  };
  Object.values(reg).forEach((s) => { s.group.visible = false; rootScene.add(s.group); });
  return reg;
}
