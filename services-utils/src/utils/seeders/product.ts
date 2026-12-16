// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { addRequest } from "../index.js";

import { seederChance } from "./chance.js";

const PRODUCT_DOCUMENT_MODEL_NAME = "Product-document";

/** Product type per article noun, so the type always matches the generated name. */
const PRODUCT_TYPE_BY_ARTICLE: Record<string, string> = {
	Shirt: "apparel",
	Jacket: "apparel",
	Pants: "apparel",
	Shoes: "footwear",
	Bag: "accessory",
	Hat: "accessory"
};

function generateProduct() {
	const chance = seederChance();
	const releaseDate = chance.date({ year: chance.integer({ min: 1980, max: 2024 }) }) as Date;
	// Same draw order as before — the seed is fixed and existing tests assert generated names.
	const word = chance.word({ capitalize: true });
	const article = chance.pickone(["Shirt", "Shoes", "Bag", "Hat", "Jacket", "Pants"]);

	return {
		Properties: {
			name: `${word} ${article}`,
			type: PRODUCT_TYPE_BY_ARTICLE[article],
			price: chance.integer({ min: 10, max: 3000 }),
			releaseDate: releaseDate.toISOString().substring(0, 10)
		}
	};
}

export function createProducts(size = 50) {
	return Array.from({ length: size }, (_, index) => addRequest(PRODUCT_DOCUMENT_MODEL_NAME, generateProduct(), index));
}
