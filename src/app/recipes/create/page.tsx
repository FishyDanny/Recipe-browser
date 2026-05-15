'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Plus, Minus, Loader2, Upload, X } from 'lucide-react';
import { RichTextEditor } from '@/components/RichTextEditor';
import { FAQEditor, FAQ } from '@/components/FAQEditor';
import { METRIC_UNITS, IMPERIAL_UNITS } from '@/lib/units';

export default function CreateRecipePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [tagQuery, setTagQuery] = useState('');
  const [suggestedTags, setSuggestedTags] = useState<
    { id: string; name: string }[]
  >([]);

  // New State for Unit System
  const [measurementSystem, setMeasurementSystem] = useState<
    'metric' | 'imperial'
  >('metric');
  const activeUnits =
    measurementSystem === 'metric' ? METRIC_UNITS : IMPERIAL_UNITS;

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    story: '',
    imageUrl: '',
    prepTime: '',
    cookTime: '',
    servings: '4',
    tags: [] as string[],
  });

  // Updated Ingredient Structure
  const [ingredients, setIngredients] = useState([
    { name: '', quantity: '', unit: 'piece' },
  ]);
  const [instructions, setInstructions] = useState<
    { text: string; image?: string }[]
  >([{ text: '' }]);
  const [activeInstructionIndex, setActiveInstructionIndex] = useState<
    number | null
  >(null);
  const [faqs, setFaqs] = useState<FAQ[]>([]);

  const handleAddIngredient = () =>
    setIngredients([...ingredients, { name: '', quantity: '', unit: 'piece' }]);
  const handleRemoveIngredient = (index: number) =>
    setIngredients(ingredients.filter((_, i) => i !== index));

  const handleIngredientChange = (
    index: number,
    field: string,
    value: string
  ) => {
    const newIngredients = [...ingredients];
    // @ts-expect-error - Dynamic assignment to state object
    newIngredients[index][field] = value;
    setIngredients(newIngredients);
  };

  const handleAddInstruction = () =>
    setInstructions([...instructions, { text: '' }]);
  const handleRemoveInstruction = (index: number) =>
    setInstructions(instructions.filter((_, i) => i !== index));
  const handleInstructionChange = (index: number, value: string) => {
    const newInstructions = [...instructions];
    newInstructions[index].text = value;
    setInstructions(newInstructions);
  };

  const handleInstructionImageRemove = (index: number) => {
    const newInstructions = [...instructions];
    newInstructions[index].image = undefined;
    setInstructions(newInstructions);
  };

  const handleTagSearch = async (query: string) => {
    setTagQuery(query);
    if (query.length > 1) {
      const res = await fetch(`/api/tags?query=${query}`);
      if (res.ok) setSuggestedTags(await res.json());
    } else {
      setSuggestedTags([]);
    }
  };

  const addTag = (tag: string) => {
    if (tag && !formData.tags.includes(tag)) {
      setFormData({ ...formData, tags: [...formData.tags, tag] });
    }
    setTagQuery('');
    setSuggestedTags([]);
  };

  const removeTag = (tagToRemove: string) => {
    setFormData({
      ...formData,
      tags: formData.tags.filter((t) => t !== tagToRemove),
    });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (activeInstructionIndex !== null) {
          const newInstructions = [...instructions];
          newInstructions[activeInstructionIndex].image =
            reader.result as string;
          setInstructions(newInstructions);
          setActiveInstructionIndex(null);
        } else {
          setFormData({ ...formData, imageUrl: reader.result as string });
        }
        setShowImageModal(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Submit called');
    setLoading(true);

    try {
      console.log('Sending request', formData);
      const res = await fetch('/api/recipes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          ingredients, // Now sends [{name, quantity, unit}]
          instructions,
          faqs,
          // We could send the preferred system if needed, but it's implicit in the units used
        }),
      });

      if (!res.ok) throw new Error('Failed to create recipe');

      const data = await res.json();
      router.push(`/recipes/${data.slug}`);
      router.refresh();
    } catch {
      alert('Error creating recipe');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <h1 className="text-3xl font-bold text-stone-800 mb-8">Share a Recipe</h1>

      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="space-y-4 bg-white p-6 rounded-2xl shadow-sm border border-stone-100">
          <h2 className="text-xl font-semibold text-stone-700">Basic Info</h2>
          <div>
            <label className="block text-sm font-medium text-stone-600 mb-1">
              Title
            </label>
            <input
              type="text"
              required
              className="w-full px-4 py-2 rounded-lg border border-stone-300 focus:ring-emerald-500 focus:border-emerald-500"
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-600 mb-1">
              Description
            </label>
            <textarea
              required
              rows={3}
              className="w-full px-4 py-2 rounded-lg border border-stone-300 focus:ring-emerald-500 focus:border-emerald-500"
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-600 mb-1">
              Cover Image
            </label>
            {formData.imageUrl && (formData.imageUrl.startsWith('data:') || formData.imageUrl.startsWith('/') || (() => { try { new URL(formData.imageUrl); return true; } catch { return false; } })()) ? (
              <div className="relative w-full h-48 rounded-lg overflow-hidden border border-stone-300 group">
                <Image
                  src={formData.imageUrl}
                  alt="Cover"
                  fill
                  unoptimized
                  className="object-cover"
                />
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, imageUrl: '' })}
                  className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowImageModal(true)}
                className="w-full h-32 rounded-lg border border-dashed border-stone-300 flex flex-col items-center justify-center text-stone-500 hover:bg-stone-50 hover:border-emerald-500 transition-colors"
              >
                <Upload size={24} className="mb-2" />
                <span>Add Cover Image</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-600 mb-1">
                Prep Time (min)
              </label>
              <input
                type="number"
                className="w-full px-4 py-2 rounded-lg border border-stone-300 focus:ring-emerald-500 focus:border-emerald-500"
                value={formData.prepTime}
                onChange={(e) =>
                  setFormData({ ...formData, prepTime: e.target.value })
                }
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-600 mb-1">
                Cook Time (min)
              </label>
              <input
                type="number"
                className="w-full px-4 py-2 rounded-lg border border-stone-300 focus:ring-emerald-500 focus:border-emerald-500"
                value={formData.cookTime}
                onChange={(e) =>
                  setFormData({ ...formData, cookTime: e.target.value })
                }
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-600 mb-1">
                Servings
              </label>
              <input
                type="number"
                className="w-full px-4 py-2 rounded-lg border border-stone-300 focus:ring-emerald-500 focus:border-emerald-500"
                value={formData.servings}
                onChange={(e) =>
                  setFormData({ ...formData, servings: e.target.value })
                }
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-600 mb-1">
              Tags
            </label>
            <div className="flex flex-wrap gap-2 mb-2">
              {formData.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-1 bg-emerald-100 text-emerald-800 rounded-full text-sm flex items-center gap-1"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    className="hover:text-emerald-900"
                  >
                    <X size={14} />
                  </button>
                </span>
              ))}
            </div>
            <div className="relative">
              <input
                type="text"
                className="w-full px-4 py-2 rounded-lg border border-stone-300 focus:ring-emerald-500 focus:border-emerald-500"
                placeholder="Search tags..."
                value={tagQuery}
                onChange={(e) => handleTagSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag(tagQuery);
                  }
                }}
              />
              {suggestedTags.length > 0 && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-stone-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                  {suggestedTags.map((tag) => (
                    <button
                      key={tag.id}
                      type="button"
                      className="w-full text-left px-4 py-2 hover:bg-stone-50"
                      onClick={() => addTag(tag.name)}
                    >
                      {tag.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4 bg-white p-6 rounded-2xl shadow-sm border border-stone-100">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-stone-700">
              Ingredients
            </h2>
            <div className="flex items-center bg-stone-100 rounded-lg p-1">
              <button
                type="button"
                onClick={() => setMeasurementSystem('metric')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
                  measurementSystem === 'metric'
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-stone-500'
                }`}
              >
                Metric
              </button>
              <button
                type="button"
                onClick={() => setMeasurementSystem('imperial')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
                  measurementSystem === 'imperial'
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-stone-500'
                }`}
              >
                Imperial
              </button>
            </div>
          </div>

          {ingredients.map((ing, i) => (
            <div key={i} className="flex gap-2 items-center">
              <input
                placeholder="Qty"
                type="number"
                step="any"
                className="w-20 px-3 py-2 rounded-lg border border-stone-300 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
                value={ing.quantity}
                onChange={(e) =>
                  handleIngredientChange(i, 'quantity', e.target.value)
                }
              />
              <div className="w-32">
                <select
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 focus:ring-emerald-500 focus:border-emerald-500 text-sm bg-white"
                  value={ing.unit}
                  onChange={(e) =>
                    handleIngredientChange(i, 'unit', e.target.value)
                  }
                >
                  {activeUnits.map((u) => (
                    <option key={u.value} value={u.value}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>
              <input
                placeholder="Item name"
                className="flex-1 px-3 py-2 rounded-lg border border-stone-300 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
                value={ing.name}
                onChange={(e) =>
                  handleIngredientChange(i, 'name', e.target.value)
                }
              />
              {ingredients.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveIngredient(i)}
                  className="text-red-400 hover:text-red-500 p-2"
                >
                  <Minus size={18} />
                </button>
              )}
            </div>
          ))}

          <button
            type="button"
            onClick={handleAddIngredient}
            className="mt-2 text-emerald-600 hover:text-emerald-700 btn-bounce flex items-center gap-1 text-sm font-medium"
          >
            <Plus size={16} /> Add Ingredient
          </button>
        </div>

        {/* Story */}
        <div className="space-y-4 bg-white p-6 rounded-2xl shadow-sm border border-stone-100">
          <h2 className="text-xl font-semibold text-stone-700">The Story</h2>
          <label className="block text-sm font-medium text-stone-600 mb-1">
            What inspired this recipe?
          </label>
          <RichTextEditor
            content={formData.story}
            onChange={(content) => setFormData({ ...formData, story: content })}
          />
        </div>

        {/* Instructions */}
        <div className="space-y-4 bg-white p-6 rounded-2xl shadow-sm border border-stone-100">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-stone-700">
              Instructions
            </h2>
            <button
              type="button"
              onClick={handleAddInstruction}
              className="text-emerald-600 hover:text-emerald-700 btn-bounce"
            >
              <Plus size={20} />
            </button>
          </div>
          {instructions.map((inst, i) => (
            <div key={i} className="flex gap-2 flex-col">
              <div className="flex gap-2">
                <span className="py-2 text-stone-400 font-mono text-sm">
                  {i + 1}.
                </span>
                <textarea
                  rows={2}
                  className="flex-1 px-4 py-2 rounded-lg border border-stone-300 focus:ring-emerald-500 focus:border-emerald-500"
                  value={inst.text}
                  onChange={(e) => handleInstructionChange(i, e.target.value)}
                />
                <div className="flex flex-col gap-2">
                  {instructions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveInstruction(i)}
                      className="text-red-400 hover:text-red-500 btn-bounce p-1"
                    >
                      <Minus size={20} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveInstructionIndex(i);
                      setShowImageModal(true);
                    }}
                    className="text-stone-400 hover:text-emerald-500 btn-bounce p-1"
                    title="Add step photo"
                  >
                    <Upload size={20} />
                  </button>
                </div>
              </div>
              {inst.image && (inst.image.startsWith('data:') || inst.image.startsWith('/') || (() => { try { new URL(inst.image); return true; } catch { return false; } })()) && (
                <div className="ml-8 relative w-32 h-32 rounded-lg overflow-hidden border border-stone-200 group">
                  <Image
                    src={inst.image}
                    alt={`Step ${i + 1}`}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleInstructionImageRemove(i)}
                    className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X size={12} />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* FAQs */}
        <div className="space-y-4 bg-white p-6 rounded-2xl shadow-sm border border-stone-100">
          <FAQEditor faqs={faqs} onChange={setFaqs} />
        </div>

        <div className="flex justify-end gap-4">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-6 py-2 text-stone-600 hover:bg-stone-100 rounded-lg transition-colors btn-bounce"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors flex items-center gap-2 btn-bounce"
          >
            {loading && <Loader2 className="animate-spin" size={18} />}
            Post Recipe
          </button>
        </div>

        {/* Image Modal */}
        {showImageModal && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-stone-900/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-xl p-6 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-lg text-stone-800">Add Image</h3>
                <button
                  onClick={() => setShowImageModal(false)}
                  className="text-stone-400 hover:text-stone-600"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-stone-600 mb-1">
                    From Link
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      placeholder="https://..."
                      className="flex-1 px-3 py-2 rounded-lg border border-stone-300 text-sm"
                      value={
                        activeInstructionIndex !== null ? '' : formData.imageUrl
                      }
                      onChange={(e) =>
                        activeInstructionIndex !== null
                          ? null
                          : setFormData({
                              ...formData,
                              imageUrl: e.target.value,
                            })
                      }
                    />
                    <button
                      type="button"
                      onClick={() => setShowImageModal(false)}
                      className="bg-emerald-600 text-white px-3 py-2 rounded-lg text-sm"
                    >
                      Use
                    </button>
                  </div>
                </div>
                <div className="text-center text-xs text-stone-400 font-medium">
                  OR
                </div>
                <label className="flex items-center justify-center gap-2 w-full py-3 border border-stone-300 rounded-lg cursor-pointer hover:bg-stone-50 transition-colors">
                  <Upload size={18} className="text-emerald-600" />
                  <span className="text-sm font-medium text-stone-600">
                    Upload from Computer
                  </span>
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*"
                    onChange={handleImageUpload}
                  />
                </label>
              </div>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
