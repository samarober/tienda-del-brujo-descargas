// Convierte un grupo de capturas en una sola, con un botón para cada una.
"use strict";

for (const vistas of document.querySelectorAll(".vistas")) {
	const figuras = [...vistas.querySelectorAll("figure")];
	const fila = document.createElement("div");
	fila.className = "elegir";

	const elegir = cual => {
		figuras.forEach((figura, i) => figura.classList.toggle("elegida", figura === cual));
		[...fila.children].forEach((boton, i) => boton.setAttribute("aria-pressed", figuras[i] === cual));
	};

	for (const figura of figuras) {
		const boton = document.createElement("button");
		boton.type = "button";
		boton.className = "boton";
		if (figura.dataset.icono) {
			const icono = new Image(32, 32);
			icono.src = figura.dataset.icono;
			icono.alt = "";
			boton.append(icono);
		}
		boton.append(figura.dataset.nombre);
		boton.addEventListener("click", () => elegir(figura));
		fila.append(boton);
	}

	vistas.prepend(fila);
	vistas.classList.add("con-botones");
	elegir(figuras.find(figura => "elegida" in figura.dataset) || figuras[0]);
}
