/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

/**
 * @packageDocumentation
 * @module relationship
 */

import { ModelPath } from "@com.mgmtp.a12.base/base-model-api";
import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";

/**
 * Lightweight index for fast id-based lookups inside a FormModel, trimmed to the subset the
 * legacy save/error-reporting path needs (element path by id).
 * @internal
 */
export interface FormModelIndex {
	readonly pathById: Record<string, string | undefined>;
}

type IndexedFormModelNode =
	| FormModel.Screen
	| FormModel.ScreenElement
	| FormModel.Row
	| FormModel.CellType
	| FormModel.RepeatOverviewColumn;

/**
 * Safe to call multiple times; the original model is not mutated.
 * @internal
 */
export function buildFormModelIndex(formModel: FormModel): FormModelIndex {
	const pathById: Record<string, string> = {};

	for (const screen of formModel.content.screens) {
		indexIfHasId(screen, []);
		const screenPath = getPathForIndexedNode(screen, []);

		for (const screenElement of screen.screenElements ?? []) {
			traverseScreenElement(screenElement, screenPath);
		}
	}

	function indexIfHasId(obj: IndexedFormModelNode, currentPath: ModelPath): void {
		if (obj.id.length === 0) {
			return;
		}

		pathById[obj.id] = ModelPath.toString(getPathForIndexedNode(obj, currentPath));
	}

	function traverseScreenElement(element: FormModel.ScreenElement, currentPath: ModelPath): void {
		indexIfHasId(element, currentPath);
		const elementPath = getPathForIndexedNode(element, currentPath);

		switch (element.type) {
			case "Section":
			case "MultiColumnSection":
				traverseScreenElements(element.screenElements, elementPath);
				break;
			case "ControlGrid":
				traverseRows(element.row, elementPath);
				break;
			case "DetachedRepeat":
				traverseRepeatOverviewColumns(element.repeatOverviewColumn, elementPath);
				traverseScreenElements(element.detailScreen.screenElements, elementPath);
				break;
			case "EmbeddedRepeat":
				traverseRepeatOverviewColumns(element.repeatOverviewColumn, elementPath);
				traverseRows(element.controlGrid.row, elementPath);
				break;
			case "InlineRepeat":
				traverseRepeatOverviewColumns(element.repeatOverviewColumn, elementPath);
				break;
			case "ButtonPanel":
			case "CustomScreenElement":
				break;
		}
	}

	function traverseScreenElements(
		elements: ReadonlyArray<FormModel.ScreenElement> | undefined,
		currentPath: ModelPath
	): void {
		for (const element of elements ?? []) {
			traverseScreenElement(element, currentPath);
		}
	}

	function traverseRows(rows: ReadonlyArray<FormModel.Row> | undefined, currentPath: ModelPath): void {
		for (const row of rows ?? []) {
			indexIfHasId(row, currentPath);
			const rowPath = getPathForIndexedNode(row, currentPath);

			for (const cell of row.cell ?? []) {
				indexIfHasId(cell, rowPath);
			}
		}
	}

	function traverseRepeatOverviewColumns(
		columns: ReadonlyArray<FormModel.RepeatOverviewColumn> | undefined,
		currentPath: ModelPath
	): void {
		for (const column of columns ?? []) {
			indexIfHasId(column, currentPath);
		}
	}

	return { pathById };
}

function getPathForIndexedNode(element: IndexedFormModelNode, currentPath: ModelPath): ModelPath {
	const pathSegmentName =
		"name" in element && typeof element.name === "string" && element.name.length > 0 ? element.name : element.id;

	return pathSegmentName.length > 0 ? [...currentPath, { elementName: pathSegmentName }] : currentPath;
}
