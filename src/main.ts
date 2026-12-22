import { supabase } from "./lib/supabase";

const { data, error } = await supabase.auth.getSession()
console.log({data, error})

const container = document.querySelector<HTMLDivElement>(".diagrama")!

const atributos = container.querySelectorAll(".atributo") as NodeListOf<HTMLDivElement>;

type attributeValueDataset = {
	default: string
} & DOMStringMap

function setToDefault(attributeValue: HTMLDivElement)
{
	const dataSet = attributeValue.dataset as attributeValueDataset
	attributeValue.textContent = dataSet.default
}

atributos.forEach((v)=>{
	v.addEventListener("keydown", (e)=>{
		const valueScope = e.target as HTMLDivElement
		switch (e.key)
		{
			case "Enter":
				e.preventDefault()
				valueScope.blur()
				break
		}
	})

	v.addEventListener("input", (e)=>{
		const valueScope = e.target as HTMLDivElement
		const text = valueScope.textContent ?? "";
		const clean = text.replace(/\D/, "").slice(0,3)
		const selection = window.getSelection()
		const cursor = selection?.anchorOffset ?? 0

		valueScope.textContent = clean

		const range = document.createRange();
		const textNode = valueScope.firstChild;

		if (!textNode)
			return

		range.setStart(textNode, Math.min(cursor, clean.length));
    	range.collapse(true);

    	selection?.removeAllRanges();
    	selection?.addRange(range);
	})

	v.addEventListener("focusin", (e)=>{
		const valueScope = e.target as HTMLDivElement

		console.log("focus on", e.target)
		valueScope.textContent = "_"
	})

	v.addEventListener("focusout", (e)=>{
		const valueScope = e.target as HTMLDivElement
		const txtContent = valueScope.textContent
		const junkFilter = /\D/
		if (junkFilter.test(txtContent))
		{
			setToDefault(valueScope)
		}
	})
})