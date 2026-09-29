'use client';

import Image from 'next/image';
import { convertStepText } from '@/lib/measures';
import { useKitchen } from './KitchenContext';

interface RecipeStep {
  text: string;
  image?: string;
}

interface RecipeStepsProps {
  steps: RecipeStep[];
  baseServings: number;
}

export function RecipeSteps({ steps, baseServings }: RecipeStepsProps) {
  const kitchen = useKitchen();
  const view = kitchen?.view ?? 'as-written';
  const source = kitchen?.source ?? 'metric';
  const scaled = kitchen && kitchen.servings !== baseServings;

  return (
    <section aria-labelledby="method-heading">
      <h2 id="method-heading" className="text-2xl font-bold text-stone-900 mb-2">
        Method
      </h2>
      {scaled && (
        <p className="text-sm text-stone-600 mb-4">
          The method is written for {baseServings} servings. Cooking times can change when you scale a lot.
        </p>
      )}
      {steps.length === 0 ? (
        <p className="text-stone-600">No steps yet.</p>
      ) : (
        <ol className="space-y-6 mt-4">
          {steps.map((step, index) => (
            <li key={index} className="flex gap-4">
              <span
                className="flex items-center justify-center w-9 h-9 rounded-full bg-stone-900 text-white font-bold text-sm shrink-0 font-display"
                aria-hidden="true"
              >
                {index + 1}
              </span>
              <div className="flex-1 pt-1">
                <p className="text-stone-800 leading-relaxed">
                  <span className="sr-only">Step {index + 1}. </span>
                  {convertStepText(step.text, { source, view })}
                </p>
                {step.image && (
                  <Image
                    src={step.image}
                    alt={`Step ${index + 1}`}
                    width={448}
                    height={256}
                    unoptimized
                    className="mt-3 rounded-lg max-w-md w-full object-cover max-h-64"
                  />
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
