// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { Relationship, type DocumentJsonRpc2Request } from "@com.mgmtp.a12.dataservices/dataservices-access";

import {
	linkEntities,
	createBrands,
	seederChance,
	createBundles,
	createProducts,
	createCategories,
	resetSeederChance
} from "../index.js";

const PRODUCT_BUNDLE = "ProductBundle";
const PRODUCT_BRAND = "ProductBrand";

const MIN_BUNDLES_PER_PRODUCT = 0;
const MAX_BUNDLES_PER_PRODUCT = 15;
const BRAND_ASSIGNMENT_LIKELIHOOD = 80;

function sanitizeId(id: string): string {
	return id.replace(/[^A-Za-z0-9]/g, "");
}

function withSanitizedId<T extends DocumentJsonRpc2Request.AddJsonRpc2Request>(request: T): T {
	return { ...request, id: sanitizeId(String(request.id)) };
}

function generateProductBundleFields() {
	const chance = seederChance();
	const date = chance.date({ year: chance.integer({ min: 2015, max: 2026 }) }) as Date;

	return {
		AdditionalFields: {
			quantity: chance.integer({ min: 1, max: 100 }),
			available: date.toISOString().substring(0, 10)
		}
	};
}

function generateProductBrandFields() {
	return {
		AdditionalFields: {
			manufacturingSite: seederChance().pickone(["Local", "Oversea", "China", "Vietnam", "Germany", "USA"])
		}
	};
}

export function createRelationshipGraph(brandCount = 50, productCount = 50, bundleCount = 50, categoryCount = 30) {
	resetSeederChance();

	const categoryRequests = createCategories(categoryCount);
	const brandRequests = createBrands(brandCount).map(withSanitizedId);
	const productRequests = createProducts(productCount).map(withSanitizedId);
	const bundleRequests = createBundles(bundleCount).map(withSanitizedId);

	const chance = seederChance();

	const productBundleLinks = productRequests.flatMap((productRequest, productIndex) => {
		const linkCount = chance.integer({
			min: MIN_BUNDLES_PER_PRODUCT,
			max: Math.min(MAX_BUNDLES_PER_PRODUCT, bundleCount)
		});

		if (linkCount === 0) {
			return [];
		}

		const bundleOffsets = chance.pickset(
			Array.from({ length: bundleCount }, (_, i) => i),
			linkCount
		);

		return bundleOffsets.map((bundleIndex) =>
			linkEntities(
				`product${productIndex}-bundle${bundleIndex}`,
				PRODUCT_BUNDLE,
				[
					{ role: "Product", docRef: `#{#${productRequest.id}.metadata.docRef}` },
					{ role: "Bundle", docRef: `#{#${bundleRequests[bundleIndex].id}.metadata.docRef}` }
				],
				generateProductBundleFields()
			)
		);
	});

	const productBrandLinks = productRequests.flatMap((productRequest, productIndex) => {
		if (!chance.bool({ likelihood: BRAND_ASSIGNMENT_LIKELIHOOD })) {
			return [];
		}

		const brandIndex = chance.integer({ min: 0, max: brandCount - 1 });

		return [
			linkEntities(
				`product${productIndex}-brand${brandIndex}`,
				PRODUCT_BRAND,
				[
					{ role: "Brand", docRef: `#{#${brandRequests[brandIndex].id}.metadata.docRef}` },
					{ role: "Product", docRef: `#{#${productRequest.id}.metadata.docRef}` }
				],
				generateProductBrandFields(),
				Relationship.LinkPosition.TOP
			)
		];
	});

	return [
		...categoryRequests,
		...brandRequests,
		...productRequests,
		...bundleRequests,
		...productBundleLinks,
		...productBrandLinks
	];
}
