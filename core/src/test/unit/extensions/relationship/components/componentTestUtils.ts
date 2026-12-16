// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";
import { OverviewModel } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

export function createOverviewModelMock(id: string): OverviewModel {
	return {
		header: {
			id,
			modelVersion: "0.0.1",
			modelType: "overview"
		},
		content: {
			configuration: {
				showFullTextSearch: true,
				enableFilter: true,
				filterConfiguration: {
					showFilterButton: true,
					showFilterBar: true,
					filterMode: OverviewModel.FilterMode.ALL
				}
			},
			columns: [
				{
					id: "testColumn",
					name: "testColumn",
					elementRef: "testField",
					width: 1
				}
			],
			rowActionGroup: {},
			subHeaderBox: {
				rightSlot: [
					{
						type: OverviewModel.ElementType.FILTER
					}
				]
			}
		}
	};
}

export function createDocumentModelMock(): DocumentModel {
	return {
		header: {
			id: "testDocumentModel",
			modelVersion: "0.0.1",
			modelType: "document"
		},
		content: {
			modelInfo: {},
			modelConfig: {
				timeZone: "UTC"
			},
			modelRoot: {
				id: "root",
				type: "Group",
				name: "root",
				repeatability: 1,
				elements: [
					{
						id: "group1",
						type: "Group",
						name: "group1",
						repeatability: 1,
						elements: [
							{
								id: "testField",
								name: "testField",
								type: "Field",
								fieldType: {
									type: "StringType"
								}
							}
						]
					}
				]
			},
			documentUniquenessCriteria: []
		}
	};
}
