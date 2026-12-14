import { dedent } from './code-excerpt';
import { EventLog, formatOffset } from './event-log';

describe('EventLog', () => {
  it('registra con tiempo relativo, en orden inverso y con capacidad acotada', () => {
    let t = 1000;
    const log = new EventLog<'a' | 'b'>(2, () => t);
    t = 1010;
    log.push('a', 'uno');
    t = 1250;
    log.push('b', 'dos');
    log.push('a', 'tres');
    expect(log.entries().map((e) => [e.kind, e.at, e.detail])).toEqual([
      ['a', 250, 'tres'],
      ['b', 250, 'dos'],
    ]);
  });

  it('clear vacía y reinicia el origen', () => {
    let t = 0;
    const log = new EventLog(5, () => t);
    t = 500;
    log.clear();
    t = 520;
    expect(log.push('x').at).toBe(20);
    expect(log.entries()).toHaveLength(1);
  });

  it('formatOffset alinea y nunca es negativo', () => {
    expect(formatOffset(42)).toBe('+   42 ms');
    expect(formatOffset(-3)).toBe('+    0 ms');
  });
});

describe('dedent', () => {
  it('elimina la sangría común y las líneas vacías de los extremos', () => {
    expect(dedent('\n    a\n      b\n\n    c\n  ')).toBe('a\n  b\n\nc');
  });
});
