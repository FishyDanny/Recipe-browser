'use client'

import { useState } from 'react'
import { ChevronDown, ChevronUp, HelpCircle } from 'lucide-react'
import { FAQ } from './FAQEditor'

export function FAQViewer({ faqs }: { faqs: FAQ[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  if (!faqs || faqs.length === 0) return null

  return (
    <div className="pt-8 border-t border-stone-200">
      <div className="flex items-center gap-2 mb-6">
        <HelpCircle className="text-emerald-700" size={24} aria-hidden="true" />
        <h2 className="text-2xl font-bold text-stone-900">Questions about this recipe</h2>
      </div>
      
      <div className="space-y-2">
        {faqs.map((faq, index) => {
          const isOpen = openIndex === index
          const panelId = `faq-panel-${index}`

          return (
            <div key={index} className="border border-stone-200 rounded-xl overflow-hidden bg-white">
              <button
                onClick={() => setOpenIndex(isOpen ? null : index)}
                className="w-full flex justify-between items-center p-4 text-left hover:bg-stone-50 transition-colors"
                aria-expanded={isOpen}
                aria-controls={panelId}
              >
                <span className="font-semibold text-stone-700">{faq.question}</span>
                {isOpen ? (
                  <ChevronUp className="text-stone-400" size={20} />
                ) : (
                  <ChevronDown className="text-stone-400" size={20} />
                )}
              </button>
              
              {isOpen && (
                <div
                  id={panelId}
                  className="p-4 pt-0 text-stone-600 text-sm leading-relaxed border-t border-stone-100 bg-stone-50/30"
                >
                  {faq.answer}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
