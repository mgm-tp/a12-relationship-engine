// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { queryHelpers, buildQueries, type Matcher, type MatcherOptions } from "@testing-library/react";

// Building custom queries based on data-role. See https://testing-library.com/docs/react-testing-library/setup#add-custom-queries
const queryAllByDataRole = (container: HTMLElement, id: Matcher, options?: MatcherOptions | undefined) =>
	queryHelpers.queryAllByAttribute("data-role", container, id, options);

const getMultipleError = (container: Element | null, dataRoleValue: string) =>
	`Found multiple elements with the data-role attribute of: ${dataRoleValue}`;
const getMissingError = (container: Element | null, dataRoleValue: string) =>
	`Unable to find an element with the data-role attribute of: ${dataRoleValue}`;

const [queryByDataRole, getAllByDataRole, getByDataRole, findAllByDataRole, findByDataRole] = buildQueries(
	queryAllByDataRole,
	getMultipleError,
	getMissingError
);

const getBySelector = (container: HTMLElement, selectors: string): HTMLElement => {
	const result = container.querySelector<HTMLElement>(selectors);

	if (!result) {
		throw queryHelpers.getElementError(`Unable to find an element by selectors: "${selectors}"`, container);
	}

	return result;
};

export * from "@testing-library/react";
export {
	queryAllByDataRole,
	queryByDataRole,
	getAllByDataRole,
	getByDataRole,
	findAllByDataRole,
	findByDataRole,
	getBySelector
};
