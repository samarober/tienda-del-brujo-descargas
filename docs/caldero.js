// El caldero de la página: se echan ingredientes, se remueve y sale lo mismo que en el juego.
// Las recetas vienen escritas en la propia página, sacadas de datos/pociones.json.
"use strict";

(() => {
	const seccion = document.querySelector(".caldero-seccion");
	const recetas = JSON.parse(document.getElementById("recetas").textContent);
	const frases = seccion.dataset;
	const casillas = [...seccion.querySelectorAll(".casilla")];
	const nombres = Object.fromEntries(casillas.map(c => [c.dataset.id, c.getAttribute("aria-label")]));
	const cartel = seccion.querySelector(".dentro");
	const [remover, vaciar, pista] = ["remover", "vaciar", "pista"].map(id => document.getElementById(id));
	const suma = lleva => Object.values(lleva).reduce((a, b) => a + b, 0);
	const CABEN = Math.max(...recetas.map(receta => suma(receta.lleva)));

	let dentro = {}, hecha = null, ultima_pista = null;

	const cabe_en = receta => Object.entries(dentro).every(([id, n]) => (receta.lleva[id] || 0) >= n);
	const posibles = () => recetas.filter(cabe_en);
	const completa = () => posibles().find(receta => suma(receta.lleva) === suma(dentro));

	function contar() {
		if (!suma(dentro)) return frases.vacio;
		const lista = Object.entries(dentro).map(([id, n]) => nombres[id] + (n > 1 ? " ×" + n : "")).join(", ");
		const consejo = completa() ? frases.listo : posibles().length ? frases.falta : suma(dentro) === CABEN ? frases.lleno : frases.mal;
		return `${frases.dentro} ${lista}. ${consejo}`;
	}

	function refrescar() {
		cartel.replaceChildren();
		if (hecha) {
			const titulo = document.createElement("strong");
			titulo.textContent = hecha.nombre;
			cartel.append(titulo, `${hecha.texto} ${frases.precio.replace("{n}", hecha.precio)}`.trim());
		} else {
			cartel.textContent = contar();
		}
		// Con «disabled» se perdería el foco de quien usa el teclado.
		for (const casilla of casillas) casilla.setAttribute("aria-disabled", !hecha && suma(dentro) >= CABEN);
		remover.disabled = Boolean(hecha) || !completa();
		vaciar.disabled = !hecha && !suma(dentro);
	}

	function vaciar_todo() {
		dentro = {};
		hecha = null;
	}

	function echar(id) {
		if (hecha) vaciar_todo();
		if (suma(dentro) >= CABEN) return;
		dentro[id] = (dentro[id] || 0) + 1;
		olla.salpicar(id);
		refrescar();
	}

	// Al pulsar un botón, el foco pasa a otro: con Intro apretado se irían pulsando todos.
	seccion.addEventListener("keydown", que => {
		if (que.repeat && que.key === "Enter") que.preventDefault();
	});
	for (const casilla of casillas) casilla.addEventListener("click", () => echar(casilla.dataset.id));
	vaciar.addEventListener("click", () => {
		vaciar_todo();
		refrescar();
		pista.focus();
	});
	remover.addEventListener("click", () => {
		hecha = completa();
		olla.terminar(hecha);
		refrescar();
		vaciar.focus();
	});
	pista.addEventListener("click", () => {
		const otras = recetas.filter(receta => receta !== ultima_pista);
		ultima_pista = otras[Math.floor(Math.random() * otras.length)];
		hecha = null;
		dentro = { ...ultima_pista.lleva };
		Object.keys(dentro).forEach(id => olla.salpicar(id));
		refrescar();
	});

	const olla = new Olla(document.getElementById("olla"), seccion.dataset.arte, () => ({ hecha, dentro, posibles: posibles() }));
	refrescar();
	seccion.querySelector(".manejo").hidden = false;
})();

// El dibujo: el caldero de la tienda, con su fuego y lo que vaya cayendo dentro.
function Olla(lienzo, arte, mirar) {
	const g = lienzo.getContext("2d");
	const quieto = matchMedia("(prefers-reduced-motion: reduce)");
	const CENTRO = 36, BOCA = 41, CAIDA = .45;
	const imagenes = {};
	const imagen = nombre => {
		if (!imagenes[nombre]) {
			imagenes[nombre] = new Image();
			imagenes[nombre].onload = () => pintar();
			imagenes[nombre].src = arte + nombre + ".png";
		}
		return imagenes[nombre];
	};
	// El líquido viene en gris: se tiñe en un lienzo aparte.
	const tinte = document.createElement("canvas");
	tinte.width = 24;
	tinte.height = 10;
	const t = tinte.getContext("2d");

	let tiempo = 0, ultimo = 0, a_la_vista = false, caen = [], brillo = null;

	this.salpicar = id => {
		if (!quieto.matches) caen.push({ id, desde: tiempo + caen.length * .12, x: CENTRO - 8 + (Math.random() * 10 - 5) });
		pintar();
	};
	this.terminar = receta => {
		brillo = { receta, desde: tiempo };
		pintar();
	};

	function color() {
		const { hecha, dentro, posibles } = mirar();
		if (hecha) return hecha.color;
		if (!Object.keys(dentro).length) return "#3b78a6";
		return posibles.length ? "#9a68c4" : "#6e6232";
	}

	function pintar_liquido() {
		const cuadro = Math.floor(tiempo * 6) % 6;
		t.globalCompositeOperation = "source-over";
		t.clearRect(0, 0, 24, 10);
		t.drawImage(imagen("liquido"), cuadro * 24, 0, 24, 10, 0, 0, 24, 10);
		t.globalCompositeOperation = "multiply";
		t.fillStyle = color();
		t.fillRect(0, 0, 24, 10);
		t.globalCompositeOperation = "destination-in";
		t.drawImage(imagen("liquido"), cuadro * 24, 0, 24, 10, 0, 0, 24, 10);
		g.drawImage(tinte, CENTRO - 12, BOCA - 5);
	}

	// La luz del fuego en el suelo, en tres óvalos.
	function pintar_luz() {
		g.fillStyle = "#e8923a";
		g.globalAlpha = .13;
		for (const radio of [34, 26, 18]) {
			const alto = Math.round(radio / 5);
			for (let fila = -alto; fila < alto; fila++) {
				const medio = Math.round(radio * Math.sqrt(1 - ((fila + .5) / alto) ** 2));
				g.fillRect(CENTRO - medio, 73 + fila, medio * 2, 1);
			}
		}
		g.globalAlpha = 1;
	}

	function pintar_burbujas() {
		g.fillStyle = color();
		for (let i = 0; i < 7; i++) {
			const vida = (tiempo * (.4 + i % 3 * .1) + i * .29) % 1;
			const lado = i % 3 ? 1 : 2;
			g.globalAlpha = 1 - vida;
			g.fillRect(Math.round(CENTRO - 9 + i * 7 % 19 + Math.sin(vida * 7 + i) * 2), Math.round(BOCA - vida * 26), lado, lado);
		}
		g.globalAlpha = 1;
	}

	// La poción sale del caldero y se queda flotando.
	function pintar_pocion() {
		const { hecha } = mirar();
		if (!hecha || !brillo) return;
		const parte = quieto.matches ? 1 : Math.min(1, (tiempo - brillo.desde) / .6);
		const y = Math.round(BOCA - 8 - 26 * (1 - (1 - parte) ** 3) + (quieto.matches ? 0 : Math.sin(tiempo * 2) * 1.4));
		g.fillStyle = "#f7d25c";
		for (let i = 0; i < 8; i++) {
			const giro = i * Math.PI / 4 + tiempo * .7, lejos = 13 + 3 * Math.sin(tiempo * 3 + i);
			g.fillRect(Math.round(CENTRO + Math.cos(giro) * lejos), Math.round(y + 8 + Math.sin(giro) * lejos), 1, 1);
		}
		g.drawImage(imagen("ico_" + hecha.id), CENTRO - 8, y);
	}

	function pintar() {
		if (!["caldero", "liquido", "fuego"].every(nombre => imagen(nombre).complete)) return;
		g.clearRect(0, 0, lienzo.width, lienzo.height);
		pintar_luz();
		g.drawImage(imagen("caldero"), CENTRO - 16, BOCA - 9);
		g.drawImage(imagen("fuego"), Math.floor(tiempo * 8) % 6 * 28, 0, 28, 14, CENTRO - 14, 58, 28, 14);
		pintar_liquido();
		pintar_burbujas();
		caen = caen.filter(cosa => tiempo - cosa.desde < CAIDA);
		for (const cosa of caen) {
			const parte = Math.max(0, (tiempo - cosa.desde) / CAIDA);
			// No se pinta por debajo de la boca: ya se ha hundido.
			const y = Math.round(parte * parte * (BOCA + 2) - 6), alto = Math.min(16, BOCA + 1 - y);
			const dibujo = imagen("ico_" + cosa.id);
			if (alto > 0 && dibujo.complete) g.drawImage(dibujo, 0, 0, 16, alto, Math.round(cosa.x), y, 16, alto);
		}
		pintar_pocion();
	}

	function avanzar(ahora) {
		if (a_la_vista && !quieto.matches) requestAnimationFrame(avanzar);
		if (ahora - ultimo < 40) return;
		tiempo += Math.min(ahora - ultimo, 100) / 1000;
		ultimo = ahora;
		pintar();
	}

	pintar();
	new IntersectionObserver(([que]) => {
		a_la_vista = que.isIntersecting;
		if (a_la_vista) requestAnimationFrame(avanzar);
	}).observe(lienzo);
}
