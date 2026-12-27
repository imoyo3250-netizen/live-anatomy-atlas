import { getLandmarks, PIN_SETS, pinnedBone } from '../data/landmarks';
import type { QuizQuestion } from '../types/anatomy';
import { getStructureForMesh } from './anatomyGraph';

const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const lowerFirst = (text: string) => text[0].toLowerCase() + text.slice(1);

/** Which number is right in the first, second and later questions on a bone, in no pattern a reader would spot. */
const RIGHT_PINS = [3, 5, 1, 6, 2, 4];

/** "Which pin marks the ischial spine?", one question for each landmark in a set of pins. */
export function buildLandmarkQuestions(): QuizQuestion[] {
  return PIN_SETS.flatMap(({ bone, region, from, names }) => {
    const part = pinnedBone(bone);
    const record = getStructureForMesh(part);
    const here = new Set(getLandmarks(part, true).map((l) => l.name));
    const shown = names.filter((name) => here.has(name));
    if (!record || shown.length < 4) return [];
    return shown.map((name, turn): QuizQuestion => {
      // The numbers move round each time, so one learnt in a question is no help in the next
      const number = RIGHT_PINS.filter((n) => n <= shown.length)[turn];
      const order = shown.map((_, i) => shown[(i - number + 1 + turn + shown.length) % shown.length]);
      return {
        id: `landmark-${slug(bone)}-${slug(name)}`,
        region,
        kind: 'landmark',
        category: 'bone',
        prompt: `Which pin marks the ${lowerFirst(name)}?`,
        markedIds: [record.id],
        targetIds: [record.id],
        pins: { bone: part, from, names: order },
        choices: order.map((n, i) => ({ id: slug(n), label: `Pin ${i + 1}`, correct: n === name })),
        highlightIds: [record.id],
        explanation: `Pin ${number} is the ${lowerFirst(name)}.`,
        source: 'Landmark names and positions from Z-Anatomy (CC BY-SA 4.0)',
        status: 'draft',
      };
    });
  });
}
