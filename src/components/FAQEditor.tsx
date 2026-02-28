'use client'

import { Plus, Trash2 } from 'lucide-react'

export interface FAQ {
  question: string
  answer: string
}

interface FAQEditorProps {
  faqs: FAQ[]
  onChange: (faqs: FAQ[]) => void
}

export function FAQEditor({ faqs, onChange }: FAQEditorProps) {
  const addFAQ = () => {
    onChange([...faqs, { question: '', answer: '' }])
  }

  const removeFAQ = (index: number) => {
    onChange(faqs.filter((_, i) => i !== index))
  }

  const updateFAQ = (index: number, field: keyof FAQ, value: string) => {
    const newFaqs = [...faqs]
    newFaqs[index][field] = value
    onChange(newFaqs)
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-stone-700">Frequently Asked Questions</h3>
        <button
          type="button"
          onClick={addFAQ}
          className="text-sm flex items-center gap-1 text-emerald-600 hover:text-emerald-700 font-medium"
        >
          <Plus size={16} /> Add Question
        </button>
      </div>

      {faqs.length === 0 && (
        <p className="text-sm text-stone-400 italic">No FAQs added yet. Add common questions to help other cooks!</p>
      )}

      <div className="space-y-3">
        {faqs.map((faq, index) => (
          <div key={index} className="border border-stone-200 rounded-lg p-4 bg-stone-50/50 group">
            <div className="flex justify-between items-start mb-2">
              <label
                htmlFor={`faq-question-${index}`}
                className="text-xs font-bold text-stone-500 uppercase tracking-wider"
              >
                Question {index + 1}
              </label>
              <button
                type="button"
                onClick={() => removeFAQ(index)}
                className="text-stone-400 hover:text-red-500 transition-colors"
                aria-label={`Remove question ${index + 1}`}
              >
                <Trash2 size={16} />
              </button>
            </div>
            <input
              id={`faq-question-${index}`}
              type="text"
              placeholder="e.g. Can I substitute the heavy cream?"
              className="w-full px-3 py-2 rounded-md border border-stone-300 focus:ring-emerald-500 focus:border-emerald-500 mb-3 text-sm"
              value={faq.question}
              onChange={(e) => updateFAQ(index, 'question', e.target.value)}
            />
            <label
              htmlFor={`faq-answer-${index}`}
              className="sr-only"
            >
              Answer for question {index + 1}
            </label>
            <textarea
              id={`faq-answer-${index}`}
              rows={2}
              placeholder="Yes, you can use coconut milk instead..."
              className="w-full px-3 py-2 rounded-md border border-stone-300 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
              value={faq.answer}
              onChange={(e) => updateFAQ(index, 'answer', e.target.value)}
            />
          </div>
        ))}
      </div>
    </div>
  )
}
