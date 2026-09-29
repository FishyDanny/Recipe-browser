'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Plus, Minus, Loader2, ImagePlus, X } from 'lucide-react';
import { RichTextEditor } from '@/components/RichTextEditor';
import { FAQEditor, type FAQ } from '@/components/FAQEditor';
import { prepareImageFile, ImageUploadError } from '@/lib/client-image';
import { detectMeasureSystem, type MeasureSystem } from '@/lib/measures';
import { UNIT_GROUPS } from '@/lib/units';

export interface FormIngredient {
  name: string;
  quantity: string;
  unit: string;
}

export interface FormStep {
  text: string;
  image?: string;
}

export interface RecipeFormValues {
  title: string;
  description: string;
  story: string;
  coverImage: string;
  prepTime: string;
  cookTime: string;
  servings: string;
  difficulty: '' | 'Easy' | 'Medium' | 'Hard';
  measureSystem: MeasureSystem;
  tags: string[];
  ingredients: FormIngredient[];
  instructions: FormStep[];
  faqs: FAQ[];
  remixNote: string;
}

interface RecipeFormProps {
  mode: 'create' | 'edit';
  recipeId?: string;
  initial: RecipeFormValues;
  /** Title of the recipe this one was remixed from, if any. */
  parentTitle?: string | null;
}

interface SaveResponse {
  slug?: string;
  error?: string;
}

interface TagSuggestion {
  id: string;
  name: string;
}

export const EMPTY_RECIPE: RecipeFormValues = {
  title: '',
  description: '',
  story: '',
  coverImage: '',
  prepTime: '',
  cookTime: '',
  servings: '4',
  difficulty: '',
  measureSystem: 'metric',
  tags: [],
  ingredients: [{ name: '', quantity: '', unit: '' }],
  instructions: [{ text: '' }],
  faqs: [],
  remixNote: '',
};

const inputClass =
  'w-full px-3 py-2.5 rounded-xl border border-stone-300 bg-white text-stone-900 focus:ring-2 focus:ring-tomato-600 focus:border-transparent';
const labelClass = 'block text-sm font-semibold text-stone-800 mb-1';
const cardClass = 'space-y-4 bg-white p-5 md:p-6 rounded-2xl border border-stone-200';

export function RecipeForm({ mode, recipeId, initial, parentTitle }: RecipeFormProps) {
  const router = useRouter();
  const [values, setValues] = useState<RecipeFormValues>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [tagQuery, setTagQuery] = useState('');
  const [suggestedTags, setSuggestedTags] = useState<TagSuggestion[]>([]);
  const [systemChosen, setSystemChosen] = useState(mode === 'edit');
  const [coverUrlInput, setCoverUrlInput] = useState('');

  const update = <K extends keyof RecipeFormValues>(key: K, value: RecipeFormValues[K]) =>
    setValues((previous) => ({ ...previous, [key]: value }));

  const detected = detectMeasureSystem(
    values.ingredients.filter((ingredient) => ingredient.name.trim()),
    values.instructions.map((step) => step.text)
  );
  const showUsHint = !systemChosen && detected === 'us' && values.measureSystem === 'metric';

  const setIngredient = (index: number, field: keyof FormIngredient, value: string) =>
    update(
      'ingredients',
      values.ingredients.map((ingredient, i) => (i === index ? { ...ingredient, [field]: value } : ingredient))
    );

  const setStep = (index: number, step: FormStep) =>
    update(
      'instructions',
      values.instructions.map((existing, i) => (i === index ? step : existing))
    );

  const readPhoto = async (file: File | undefined): Promise<string | null> => {
    if (!file) return null;
    setPhotoError(null);
    try {
      return await prepareImageFile(file);
    } catch (uploadError) {
      setPhotoError(uploadError instanceof ImageUploadError ? uploadError.message : "Couldn't add that photo.");
      return null;
    }
  };

  const handleTagSearch = async (query: string) => {
    setTagQuery(query);
    if (query.trim().length > 1) {
      try {
        const res = await fetch(`/api/tags?query=${encodeURIComponent(query.trim())}`);
        if (res.ok) setSuggestedTags(await res.json());
      } catch {
        setSuggestedTags([]);
      }
    } else {
      setSuggestedTags([]);
    }
  };

  const addTag = (tag: string) => {
    const clean = tag.trim().toLowerCase();
    if (clean && !values.tags.includes(clean)) update('tags', [...values.tags, clean]);
    setTagQuery('');
    setSuggestedTags([]);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const ingredients = values.ingredients
      .filter((ingredient) => ingredient.name.trim())
      .map((ingredient) => ({
        name: ingredient.name.trim(),
        quantity: ingredient.quantity.trim(),
        ...(ingredient.unit ? { unit: ingredient.unit } : {}),
      }));
    const instructions = values.instructions
      .filter((step) => step.text.trim())
      .map((step) => ({ text: step.text.trim(), ...(step.image ? { image: step.image } : {}) }));

    if (ingredients.length === 0) {
      setError('Add at least one ingredient.');
      return;
    }
    if (instructions.length === 0) {
      setError('Add at least one step to the method.');
      return;
    }

    const payload = {
      title: values.title.trim(),
      description: values.description.trim(),
      story: values.story,
      photos: values.coverImage ? [values.coverImage] : [],
      prepTime: values.prepTime,
      cookTime: values.cookTime,
      servings: values.servings,
      ...(values.difficulty ? { difficulty: values.difficulty } : {}),
      measureSystem: values.measureSystem,
      tags: values.tags,
      ingredients,
      instructions,
      faqs: values.faqs.filter((faq) => faq.question.trim() && faq.answer.trim()),
      ...(parentTitle ? { remixNote: values.remixNote } : {}),
    };

    setSaving(true);
    try {
      const res = await fetch(mode === 'create' ? '/api/recipes' : `/api/recipes/${recipeId}`, {
        method: mode === 'create' ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data: SaveResponse = await res.json().catch(() => ({}));
      if (!res.ok || !data.slug) {
        setError(data.error ?? "Couldn't save the recipe. Check the fields and try again.");
        return;
      }
      router.push(`/recipes/${data.slug}`);
      router.refresh();
    } catch {
      setError("Couldn't reach RecipeBrowser. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {parentTitle && (
        <section className={cardClass} aria-labelledby="remix-heading">
          <h2 id="remix-heading" className="text-xl font-semibold text-stone-900">
            Your version of {parentTitle}
          </h2>
          <div>
            <label htmlFor="remix-note-field" className={labelClass}>
              What did you change?
            </label>
            <textarea
              id="remix-note-field"
              rows={2}
              maxLength={280}
              className={inputClass}
              value={values.remixNote}
              onChange={(event) => update('remixNote', event.target.value)}
              placeholder="For example: slow cooker instead of the oven, less stock, extra garlic"
            />
            <p className="text-xs text-stone-600 mt-1">Shown in the family recipe tree next to your version.</p>
          </div>
        </section>
      )}

      <section className={cardClass} aria-labelledby="basics-heading">
        <h2 id="basics-heading" className="text-xl font-semibold text-stone-900">
          The basics
        </h2>
        <div>
          <label htmlFor="recipe-title" className={labelClass}>
            Recipe name
          </label>
          <input
            id="recipe-title"
            type="text"
            required
            minLength={3}
            maxLength={120}
            className={inputClass}
            value={values.title}
            onChange={(event) => update('title', event.target.value)}
          />
        </div>

        <div>
          <label htmlFor="recipe-description" className={labelClass}>
            Short description
          </label>
          <textarea
            id="recipe-description"
            rows={3}
            maxLength={2000}
            className={inputClass}
            value={values.description}
            onChange={(event) => update('description', event.target.value)}
          />
        </div>

        <div>
          <span className={labelClass} id="cover-label">
            Cover photo <span className="font-normal text-stone-600">(optional)</span>
          </span>
          {values.coverImage ? (
            <div className="relative w-full h-48 rounded-xl overflow-hidden border border-stone-300">
              <Image src={values.coverImage} alt="Cover photo preview" fill sizes="640px" unoptimized className="object-cover" />
              <button
                type="button"
                onClick={() => update('coverImage', '')}
                className="absolute top-2 right-2 inline-flex items-center gap-1 px-3 py-1.5 bg-stone-900/85 text-white text-sm rounded-full"
              >
                <X size={14} aria-hidden="true" /> Remove photo
              </button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row gap-3" aria-labelledby="cover-label">
              <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-stone-400 text-stone-800 cursor-pointer hover:bg-stone-50 focus-within:outline focus-within:outline-2 focus-within:outline-tomato-600">
                <ImagePlus size={18} aria-hidden="true" /> Upload a photo
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={async (event) => {
                    const photo = await readPhoto(event.target.files?.[0]);
                    event.target.value = '';
                    if (photo) update('coverImage', photo);
                  }}
                />
              </label>
              <div className="flex flex-1 gap-2">
                <label htmlFor="cover-url" className="sr-only">
                  Or paste a photo web address
                </label>
                <input
                  id="cover-url"
                  type="url"
                  placeholder="or paste https://... photo address"
                  className={inputClass}
                  value={coverUrlInput}
                  onChange={(event) => setCoverUrlInput(event.target.value)}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (coverUrlInput.startsWith('https://')) {
                      update('coverImage', coverUrlInput);
                      setCoverUrlInput('');
                    } else {
                      setPhotoError('Photo addresses need to start with https://');
                    }
                  }}
                  className="px-4 rounded-xl bg-stone-100 text-stone-800 font-semibold hover:bg-stone-200"
                >
                  Use
                </button>
              </div>
            </div>
          )}
          {photoError && (
            <p role="alert" className="text-sm text-red-700 mt-2">
              {photoError}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <label htmlFor="recipe-prep" className={labelClass}>
              Prep (min)
            </label>
            <input id="recipe-prep" type="number" min={0} inputMode="numeric" className={inputClass} value={values.prepTime} onChange={(event) => update('prepTime', event.target.value)} />
          </div>
          <div>
            <label htmlFor="recipe-cook" className={labelClass}>
              Cook (min)
            </label>
            <input id="recipe-cook" type="number" min={0} inputMode="numeric" className={inputClass} value={values.cookTime} onChange={(event) => update('cookTime', event.target.value)} />
          </div>
          <div>
            <label htmlFor="recipe-servings" className={labelClass}>
              Serves
            </label>
            <input id="recipe-servings" type="number" min={1} max={99} required inputMode="numeric" className={inputClass} value={values.servings} onChange={(event) => update('servings', event.target.value)} />
          </div>
          <div>
            <label htmlFor="recipe-difficulty" className={labelClass}>
              Difficulty
            </label>
            <select
              id="recipe-difficulty"
              className={inputClass}
              value={values.difficulty}
              onChange={(event) => update('difficulty', event.target.value as RecipeFormValues['difficulty'])}
            >
              <option value="">Not set</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="recipe-tag-search" className={labelClass}>
            Tags
          </label>
          {values.tags.length > 0 && (
            <ul className="flex flex-wrap gap-2 mb-2" aria-label="Chosen tags">
              {values.tags.map((tag) => (
                <li key={tag} className="px-2.5 py-1 bg-stone-100 text-stone-800 rounded-full text-sm flex items-center gap-1">
                  {tag}
                  <button
                    type="button"
                    onClick={() => update('tags', values.tags.filter((t) => t !== tag))}
                    aria-label={`Remove tag ${tag}`}
                    className="rounded-full p-0.5 hover:bg-stone-200"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="relative">
            <input
              id="recipe-tag-search"
              type="text"
              className={inputClass}
              placeholder="Type a tag and press Enter, e.g. dinner"
              value={tagQuery}
              onChange={(event) => handleTagSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  addTag(tagQuery);
                }
              }}
            />
            {suggestedTags.length > 0 && (
              <ul className="absolute z-10 w-full mt-1 bg-white border border-stone-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                {suggestedTags.map((tag) => (
                  <li key={tag.id}>
                    <button type="button" className="w-full text-left px-4 py-2 hover:bg-stone-50" onClick={() => addTag(tag.name)}>
                      {tag.name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <section className={cardClass} aria-labelledby="ingredients-form-heading">
        <h2 id="ingredients-form-heading" className="text-xl font-semibold text-stone-900">
          Ingredients
        </h2>

        <fieldset>
          <legend className={labelClass}>Measures used in this recipe</legend>
          <div className="grid sm:grid-cols-2 gap-2">
            {(
              [
                ['metric', 'Australian', '250 ml cup, 20 ml tablespoon, grams, °C'],
                ['us', 'US', 'US cups, sticks, ounces and pounds, °F'],
              ] as const
            ).map(([system, title, detail]) => (
              <label
                key={system}
                className={`flex gap-3 p-3 rounded-xl border cursor-pointer ${
                  values.measureSystem === system ? 'border-tomato-600 bg-tomato-50' : 'border-stone-300 bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="measure-system"
                  value={system}
                  checked={values.measureSystem === system}
                  onChange={() => {
                    update('measureSystem', system);
                    setSystemChosen(true);
                  }}
                  className="mt-1 accent-tomato-600"
                />
                <span>
                  <span className="block font-semibold text-stone-900">{title}</span>
                  <span className="block text-sm text-stone-700">{detail}</span>
                </span>
              </label>
            ))}
          </div>
          {showUsHint && (
            <p className="mt-2 text-sm text-stone-800 bg-amber-50 border border-amber-200 rounded-xl p-3" role="status">
              This looks like a US recipe (sticks, pounds, °F or US ingredient names).{' '}
              <button
                type="button"
                className="font-semibold underline text-tomato-700"
                onClick={() => {
                  update('measureSystem', 'us');
                  setSystemChosen(true);
                }}
              >
                Mark it as US measures
              </button>{' '}
              so readers can convert it to Australian measures.
            </p>
          )}
        </fieldset>

        <ul className="space-y-3">
          {values.ingredients.map((ingredient, index) => (
            <li key={index} className="grid grid-cols-[5rem_1fr_auto] sm:grid-cols-[5rem_7.5rem_1fr_auto] gap-2 items-center">
              <input
                aria-label={`Ingredient ${index + 1} amount`}
                placeholder="1 1/2"
                type="text"
                inputMode="decimal"
                maxLength={40}
                className={inputClass}
                value={ingredient.quantity}
                onChange={(event) => setIngredient(index, 'quantity', event.target.value)}
              />
              <select
                aria-label={`Ingredient ${index + 1} unit`}
                className={inputClass}
                value={ingredient.unit}
                onChange={(event) => setIngredient(index, 'unit', event.target.value)}
              >
                <option value="">no unit</option>
                {UNIT_GROUPS.map((group) => (
                  <optgroup key={group.label} label={group.label}>
                    {group.units.map((unit) => (
                      <option key={unit.value} value={unit.value}>
                        {unit.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <input
                aria-label={`Ingredient ${index + 1} name`}
                placeholder="plain flour"
                maxLength={200}
                className={`${inputClass} order-last col-span-3 sm:order-none sm:col-span-1`}
                value={ingredient.name}
                onChange={(event) => setIngredient(index, 'name', event.target.value)}
              />
              <button
                type="button"
                onClick={() => update('ingredients', values.ingredients.filter((_, i) => i !== index))}
                disabled={values.ingredients.length === 1}
                aria-label={`Remove ingredient ${index + 1}`}
                className="p-2 rounded-lg text-stone-600 hover:text-red-700 hover:bg-red-50 disabled:opacity-30"
              >
                <Minus size={18} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => update('ingredients', [...values.ingredients, { name: '', quantity: '', unit: '' }])}
          className="inline-flex items-center gap-1 text-tomato-700 font-semibold hover:underline"
        >
          <Plus size={16} aria-hidden="true" /> Add an ingredient
        </button>
      </section>

      <section className={cardClass} aria-labelledby="method-form-heading">
        <h2 id="method-form-heading" className="text-xl font-semibold text-stone-900">
          Method
        </h2>
        <ol className="space-y-4">
          {values.instructions.map((step, index) => (
            <li key={index} className="flex gap-3">
              <span className="pt-2.5 text-stone-700 font-semibold w-6 text-right" aria-hidden="true">
                {index + 1}.
              </span>
              <div className="flex-1 space-y-2">
                <textarea
                  aria-label={`Step ${index + 1}`}
                  rows={2}
                  maxLength={3000}
                  className={inputClass}
                  value={step.text}
                  onChange={(event) => setStep(index, { ...step, text: event.target.value })}
                />
                <div className="flex flex-wrap items-center gap-3">
                  {step.image ? (
                    <div className="relative w-28 h-20 rounded-lg overflow-hidden border border-stone-200">
                      <Image src={step.image} alt={`Step ${index + 1} photo`} fill sizes="112px" unoptimized className="object-cover" />
                      <button
                        type="button"
                        onClick={() => setStep(index, { text: step.text })}
                        className="absolute top-1 right-1 bg-stone-900/85 text-white rounded-full p-1"
                        aria-label={`Remove photo from step ${index + 1}`}
                      >
                        <X size={12} aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <label className="inline-flex items-center gap-1 text-sm text-stone-700 cursor-pointer hover:underline focus-within:outline focus-within:outline-2 focus-within:outline-tomato-600 rounded">
                      <ImagePlus size={16} aria-hidden="true" /> Add a photo to step {index + 1}
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={async (event) => {
                          const photo = await readPhoto(event.target.files?.[0]);
                          event.target.value = '';
                          if (photo) setStep(index, { ...step, image: photo });
                        }}
                      />
                    </label>
                  )}
                  {values.instructions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => update('instructions', values.instructions.filter((_, i) => i !== index))}
                      className="text-sm text-stone-700 hover:text-red-700 hover:underline"
                    >
                      Remove step {index + 1}
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={() => update('instructions', [...values.instructions, { text: '' }])}
          className="inline-flex items-center gap-1 text-tomato-700 font-semibold hover:underline"
        >
          <Plus size={16} aria-hidden="true" /> Add a step
        </button>
      </section>

      <section className={cardClass} aria-labelledby="story-form-heading">
        <h2 id="story-form-heading" className="text-xl font-semibold text-stone-900">
          The story behind it <span className="text-base font-normal text-stone-600">(optional)</span>
        </h2>
        <p className="text-sm text-stone-700">Where the recipe came from, who taught you, what you serve it with.</p>
        <RichTextEditor content={values.story} onChange={(story) => update('story', story)} ariaLabel="The story behind it" />
      </section>

      <section className={cardClass}>
        <FAQEditor faqs={values.faqs} onChange={(faqs) => update('faqs', faqs)} />
      </section>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-800 p-3">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-3">
        <button type="button" onClick={() => router.back()} className="px-5 py-2.5 text-stone-800 hover:bg-stone-100 rounded-full font-semibold">
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-tomato-600 hover:bg-tomato-700 text-white rounded-full font-semibold disabled:opacity-60"
        >
          {saving && <Loader2 className="animate-spin" size={18} aria-hidden="true" />}
          {mode === 'create' ? 'Post recipe' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}
