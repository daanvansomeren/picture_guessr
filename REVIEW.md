# Tristan, Roos, Rik

### Wat is het tegengekomen probleem?
Praktisch geen comments om dingen uit te leggen, wat het begrijpen van de code (en al helemaal specifieke onderdelen ervan) bijna onmogelijk maakt.

### Hoe zou je dit beter kunnen maken?
Naast het natuurlijk toevoegen van de comments, belangrijk om daarbij ook de algehele structuur erbij te vermelden. Waar wordt dit voor gebruikt? (bij specifieke functies)

### Wat voor afweging maak je? Vaak is een keuze voor iets ook een keuze tegen iets anders.
Dit is geen afweging geweest, behalve als je tijdbesparing een afweging zou kunnen noemen. Dit moet nog inderdaad beter.

### Illustreer met enkele voorbeelden.
"use client";

import { useActionState } from "react";
import { submitWeeklyAssignment } from "./actions";

type AssignmentFormProps = {
  roomCode: string;
  weekNumber: number;
};

export default function AssignmentForm({ roomCode, weekNumber }: AssignmentFormProps) {
  const [state, formAction, isPending] = useActionState(submitWeeklyAssignment, {});

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded border p-4">
      <input type="hidden" name="code" value={roomCode} />
      <input type="hidden" name="weekNumber" value={weekNumber} />

      <label htmlFor={`prompt-${weekNumber}`} className="font-medium">
        Your assignment prompt
      </label>
      <textarea
        id={`prompt-${weekNumber}`}
        name="prompt"
        required
        minLength={1}
        maxLength={300}
        rows={3}
        placeholder="For example: Take a photo of something red."
        className="rounded border p-2"
      />
      <p className="text-xs text-gray-600">Maximum 300 characters. You can submit this only once.</p>

      {state.error && (
        <p role="alert" className="rounded bg-red-100 p-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="self-start rounded bg-indigo-600 px-4 py-2 font-medium text-white disabled:opacity-50"
      >
        {isPending ? "Submitting…" : "Submit assignment"}
      </button>
    </form>
  );
}

Dit is bijvoorbeeld de form om een prompt/opdracht voor die week mee te geven. Geen enkele comment over hoe het werkt, zelfs niet aan de bovenkant van het bestand om een overzicht te geven van wat het doet.

### Wat is het tegengekomen probleem?
Readme is verouderd, en zou nog andere dingen kunnen bevatten zoals hoe de database op supabase gestructureerd is.

### Hoe zou je dit beter kunnen maken?
Stap voor stap uitleggen hoe men de app installeert als pwa en dan te gebruiken. Ook fijn als het kort benoemt hoe de app gestructureerd is.

### Wat voor afweging maak je? Vaak is een keuze voor iets ook een keuze tegen iets anders.
Geen afweging.

### Illustreer met enkele voorbeelden.
Er staat alleen de standaard readme file van Nest.js, met de create-app bootstrap.

### Wat is het tegengekomen probleem?
Prompts kunnen niet worden meegegeven.

### Hoe zou je dit beter kunnen maken?
Ik ben bezig met een sql migratie dus ik ben bewust van deze error. Ik ga het 'beter' maken door het puntensysteem te veranderen.

### Wat voor afweging maak je? Vaak is een keuze voor iets ook een keuze tegen iets anders.
De afweging is meer een spelafweging. Het leek mij leuker om het spel minder te laten draaien om een foto in te sturen waarbij het moeilijk is om te zien dat jij hem hebt gesubmit. Hierdoor kan je iets creatiever zijn met wat je wel en niet doet.
