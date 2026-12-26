// La portada del juego, viva: las mismas capas y medidas que escenas/ui/portada.gd.
// Se pinta a 480×270, como el juego, y se amplía por un número entero para que los píxeles sean cuadrados.
"use strict";

(() => {
	const ANCHO = 480, ALTO = 270;
	const LUNA = [268, 44], CHIMENEA = [403, 79], CALDERO = [238, 205], BRUJO = [217, 211];
	// Centro, radio y desfase de cada luz de la casa.
	const LUCES = [[328, 188, 26, 0], [397, 188, 26, 1.7], [362, 124, 20, 3.1], [362, 210, 34, 4.4]];
	// Dónde empieza, a qué altura, cuánto corre y cuánto se ve cada nube.
	const NUBES = [[20, 118, 3, .5], [210, 92, 4.5, .4], [380, 60, 2.4, .35], [120, 142, 5.5, .6]];
	const NOMBRES = ["ui_portada_cielo", "ui_portada_montes", "ui_portada_claro", "ui_portada_nube", "ui_portada_caldero", "cuervo", "brujo"];
	const FOTOGRAMA = 1000 / 20;

	const seccion = document.querySelector(".portada");
	const lienzo = seccion.querySelector(".paisaje");
	const g = lienzo.getContext("2d");
	const quieto = matchMedia("(prefers-reduced-motion: reduce)");
	const arte = {};
	// Empieza con el cuervo delante de la luna. Sin animaciones, se queda así.
	let tiempo = 9, ultimo = 0, a_la_vista = true;

	const estrellas = [];
	while (estrellas.length < 90) {
		const e = { x: Math.floor(Math.random() * ANCHO), y: Math.floor(Math.random() * 151), desfase: Math.random() * 7 };
		if (Math.hypot(e.x - LUNA[0], e.y - LUNA[1]) > 34) estrellas.push(e);
	}

	const resto = (valor, entre) => valor - Math.floor(valor / entre) * entre;
	const { sin, cos, abs, round, floor } = Math;

	function punto(x, y, ancho, alto, color, fuerza = 1) {
		g.globalAlpha = Math.max(0, Math.min(1, fuerza));
		g.fillStyle = color;
		g.fillRect(round(x), round(y), ancho, alto);
	}

	// Por filas y no con arc(), que suaviza el borde y aquí se notaría.
	function disco(x, y, radio, color, fuerza) {
		for (let fila = Math.ceil(-radio); fila < radio; fila++) {
			const medio = round(Math.sqrt(Math.max(0, radio * radio - fila * fila)));
			if (medio) punto(x - medio, y + fila, medio * 2, 1, color, fuerza);
		}
	}

	function resplandor(x, y, radio, color, fuerza) {
		for (const parte of [1, .72, .45]) disco(x, y, radio * parte, color, fuerza);
	}

	function capa(nombre, x = 0, y = 0, fuerza = 1) {
		g.globalAlpha = fuerza;
		g.drawImage(arte[nombre], floor(x), floor(y));
	}

	function cuadro(nombre, sx, sy, ancho, alto, x, y) {
		g.globalAlpha = 1;
		g.drawImage(arte[nombre], sx, sy, ancho, alto, floor(x), floor(y), ancho, alto);
	}

	function pintar_cielo() {
		capa("ui_portada_cielo");
		estrellas.forEach((e, i) => {
			const brillo = .55 + .45 * sin(tiempo * (.8 + i % 5 * .35) + e.desfase);
			const color = i % 3 ? "#fffbe8" : "#8fd3e0";
			punto(e.x, e.y, 1, 1, color, brillo);
			// Unas pocas grandes, con destello en cruz.
			if (i % 11 || brillo <= .6) return;
			for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) punto(e.x + x, e.y + y, 1, 1, color, (brillo - .6) * 1.6);
		});
		for (const [x, y, corre, fuerza] of NUBES) capa("ui_portada_nube", resto(x + tiempo * corre, 600) - 100, y, fuerza);
		capa("ui_portada_montes");
	}

	function pintar_cuervo_y_humo() {
		const vuelo = resto(tiempo / 17, 1);
		cuadro("cuervo", (1 + floor(tiempo * 6) % 2) * 16, 0, 16, 16, -20 + vuelo * 540, 66 + sin(tiempo * 1.1) * 7 - vuelo * 52);
		for (let i = 0; i < 9; i++) {
			const vida = resto(tiempo * .16 + i / 9, 1);
			disco(CHIMENEA[0] + vida * vida * 46 + sin(vida * 9 + i) * 3, CHIMENEA[1] - vida * 72, 2.5 + vida * 8,
				i % 2 ? "#c7a0e6" : "#9a9cab", .5 * (1 - vida));
		}
	}

	function pintar_caldero() {
		const [x, y] = CALDERO;
		resplandor(x + 20, y + 28, 30 + sin(tiempo * 7) * 2, "#e8923a", .09);
		for (let i = 0; i < 7; i++) {
			const alto = 5 + abs(sin(tiempo * (5 + i % 3) + i * 1.9)) * 6;
			punto(x + 7 + i * 4, y + 32 - alto, 4, Math.ceil(alto), "#c4622f");
			punto(x + 8 + i * 4, y + 33 - alto * .7, 2, Math.ceil(alto * .7), "#f7d25c");
		}
		capa("ui_portada_caldero", x, y);
		resplandor(x + 20, y + 2, 20 + sin(tiempo * 1.8) * 2, "#86b866", .07);
		for (let i = 0; i < 8; i++) {
			const vida = resto(tiempo * (.35 + i % 3 * .09) + i * .29, 1);
			disco(x + 11 + i * 5 % 19 + sin(vida * 7 + i) * 2, y + 5 - vida * 34, 1 + i % 3 * .8, i % 2 ? "#86b866" : "#adc163", 1 - vida);
		}
	}

	function pintar_brujo_y_luciernagas() {
		disco(BRUJO[0] + 8, BRUJO[1] + 23, 6, "#1b1426", .35);
		const cual = resto(tiempo, 3.7) < .13 ? 5 : resto(tiempo, 1.8) < .9 ? 4 : 0;
		cuadro("brujo", cual * 16, 72, 16, 24, ...BRUJO);
		for (let i = 0; i < 16; i++) {
			const t = tiempo * (.25 + i % 4 * .07) + i * 2.4;
			const x = resto(i * 71, 470) + sin(t) * 16, y = 206 + resto(i * 23, 52) + cos(t * 1.7) * 8;
			const brillo = Math.max(0, sin(tiempo * 1.6 + i * 1.3));
			disco(x, y, 3, "#adc163", brillo * .25);
			punto(x, y, 1, 1, "#fffbe8", brillo);
		}
	}

	function pintar() {
		pintar_cielo();
		pintar_cuervo_y_humo();
		capa("ui_portada_claro");
		for (const [x, y, radio, desfase] of LUCES) resplandor(x, y, radio + sin(tiempo * 2.3 + desfase) * 1.5, "#e8923a", .07);
		pintar_caldero();
		pintar_brujo_y_luciernagas();
	}

	// En un teléfono se enseña la mitad derecha, donde están el brujo, el caldero y la casa.
	function colocar() {
		const densidad = window.devicePixelRatio || 1;
		// Los mismos anchos que en estilo.css: con «apilada», el cartel va debajo del dibujo.
		const ancho = seccion.clientWidth, estrecha = ancho <= 700, apilada = ancho <= 1000;
		const pixeles = ancho * densidad;
		const escala = (estrecha ? Math.max(round(pixeles / 250), Math.ceil(pixeles / 310)) : Math.ceil(pixeles / ANCHO)) / densidad;
		lienzo.style.width = ANCHO * escala + "px";
		lienzo.style.height = ALTO * escala + "px";
		// La portada nunca es más alta que el dibujo: debajo no habría nada.
		seccion.style.setProperty("--dibujo", ALTO * escala + "px");
		seccion.style.setProperty("--hueco", 238 * escala - 125 + "px");
		lienzo.style.left = (estrecha ? ancho / 2 - 325 * escala : (ancho - ANCHO * escala) / 2) + "px";
		// Si no cabe entero se recorta el cielo, pero siempre se ven los pies del brujo.
		lienzo.style.top = (apilada ? 0 : Math.min(0, seccion.clientHeight - 240 * escala)) + "px";
	}

	function avanzar(ahora) {
		if (a_la_vista && !quieto.matches) requestAnimationFrame(avanzar);
		if (ahora - ultimo < FOTOGRAMA) return;
		// Tras un rato en otra pestaña no hay que dar un salto.
		tiempo += Math.min(ahora - ultimo, 100) / 1000;
		ultimo = ahora;
		pintar();
	}

	Promise.all(NOMBRES.map(async nombre => {
		arte[nombre] = new Image();
		arte[nombre].src = seccion.dataset.arte + nombre + ".png";
		await arte[nombre].decode();
	})).then(() => {
		// El fondo de estilo.css es para quien no tenga JavaScript.
		seccion.style.backgroundImage = "none";
		colocar();
		pintar();
		addEventListener("resize", colocar);
		quieto.addEventListener("change", () => requestAnimationFrame(avanzar));
		new IntersectionObserver(([que]) => {
			a_la_vista = que.isIntersecting;
			if (a_la_vista) requestAnimationFrame(avanzar);
		}).observe(seccion);
	});

	document.querySelector(".otro-sistema").hidden = /Windows/.test(navigator.userAgent);
})();
