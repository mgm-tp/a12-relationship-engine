// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Mutable } from "../../../../../../src/internal/steps/RuM/extraction/phase-4-overview-decoration/types.js";
import type { OverviewModel } from "../../../../../../src/models/overview-model.js";

export interface CanonicalOverviewFixtureOptions {
	readonly labels?: Mutable<OverviewModel["header"]>["labels"];
	readonly configuration?: Partial<Mutable<OverviewModel.Configuration>>;
	readonly columns?: Mutable<OverviewModel.Content>["columns"];
	readonly rowActionGroup?: Mutable<OverviewModel.RowActionGroup>;
	readonly rowActivation?: Mutable<OverviewModel.RowActivation>;
}

export function createOverviewModelFixture(
	id: string,
	options: CanonicalOverviewFixtureOptions = {}
): Mutable<OverviewModel> {
	const header: Mutable<OverviewModel["header"]> = {
		id,
		modelType: "overview",
		modelVersion: "1.0.0",
		annotations: [],
		modelReferences: [],
		...(options.labels ? { labels: options.labels } : {})
	};

	const content: Mutable<OverviewModel.Content> = {
		configuration: {
			enableFilter: false,
			...options.configuration
		},
		columns: options.columns ?? [],
		rowActionGroup: options.rowActionGroup ?? {}
	};

	if (options.rowActivation) {
		content.rowActivation = options.rowActivation;
	}

	return {
		header,
		content
	};
}
