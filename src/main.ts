const container = document.querySelector<HTMLDivElement>(".diagrama")!

const atributos = container.querySelectorAll(".atributo") as NodeListOf<HTMLDivElement>;
const resetButton = document.getElementById("resetar") as HTMLButtonElement

type safeAttr = Element & {dataset: DOMStringMap & {default: string}}

function setToDefault(attribute: HTMLDivElement)
{
	const valorEl = attribute.querySelector(".valor") as Element & {
		textContent: string
	}
	const a = attribute.dataset.default as string
	console.log(valorEl)
	valorEl.textContent = a
}

atributos.forEach((v)=>{
	v.addEventListener("keydown", (e)=>{
		const attributeScope = e.target as HTMLDivElement

		if (e.key === "Enter")
		{
			e.preventDefault()
			attributeScope.blur();
		}
	})

	v.addEventListener("input", (e)=>{
		const attributeScope = e.target as HTMLDivElement

		const limpo = attributeScope.textContent.replace(/[^\d-]/g, "").slice(0, 3);
    	if (attributeScope.textContent !== limpo) {
        	attributeScope.textContent = limpo;
    	}
	})

	v.addEventListener("focusin", (e)=>{
		const attributeScope = e.target as HTMLDivElement

		attributeScope.textContent = ""
	})

	v.addEventListener("focusout", (e)=>{
		const attributeScope = e.target as HTMLDivElement
		const txtContent = attributeScope.textContent
		if (txtContent.trim() === "")
		{
			console.log("able to erase")
			setToDefault(v)
		}
	})
})

resetButton.addEventListener("click", () => {
    atributos.forEach((attr) => {
        setToDefault(attr)
    });
});