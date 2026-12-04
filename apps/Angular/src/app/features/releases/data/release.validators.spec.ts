import { FormControl, FormGroup } from '@angular/forms';
import { atLeastOneTeam, productionSignOffValidator, semverValidator } from './release.validators';

describe('release validators', () => {
  it('semverValidator acepta MAJOR.MINOR.PATCH y prerelease', () => {
    for (const v of ['1.0.0', '10.2.33', '2.0.0-rc.1', '']) expect(semverValidator(new FormControl(v))).toBeNull();
    for (const v of ['1.2', '01.0.0', 'v1.0.0', '1.0.0.0']) expect(semverValidator(new FormControl(v))).toEqual({ semver: true });
  });

  const build = (environment: string, teams: Record<string, boolean>) =>
    new FormGroup({
      environment: new FormControl(environment),
      teams: new FormGroup(Object.fromEntries(Object.entries(teams).map(([k, v]) => [k, new FormControl(v)]))),
    });

  it('productionSignOffValidator exige QA y DevOps sólo en prod', () => {
    expect(productionSignOffValidator(build('qa', { QA: false, DevOps: false }))).toBeNull();
    expect(productionSignOffValidator(build('prod', { QA: true, DevOps: true }))).toBeNull();
    expect(productionSignOffValidator(build('prod', { QA: true, DevOps: false }))).toEqual({ productionSignOff: { missing: ['DevOps'] } });
  });

  it('atLeastOneTeam rechaza grupos vacíos', () => {
    expect(atLeastOneTeam(new FormGroup({ QA: new FormControl(false) }))).toEqual({ noTeams: true });
    expect(atLeastOneTeam(new FormGroup({ QA: new FormControl(true) }))).toBeNull();
  });
});
