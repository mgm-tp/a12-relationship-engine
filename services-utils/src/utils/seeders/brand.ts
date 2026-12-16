// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { addRequest } from "../index.js";

import { seederChance } from "./chance.js";

const BRAND_DOCUMENT_MODEL_NAME = "Brand-document";

function generateBrand() {
	const chance = seederChance();

	return {
		Properties: {
			name: chance.company(),
			taxId: chance.string({ length: 8, pool: "0123456789" })
		}
	};
}

export function createBrands(size = 50) {
	return Array.from({ length: size }, (_, index) => addRequest(BRAND_DOCUMENT_MODEL_NAME, generateBrand(), index));
}
