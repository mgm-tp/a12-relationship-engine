// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { render, screen, within, configure } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { vi, test, expect, describe, afterAll, beforeAll, type Mock } from "vitest";

import type { IGeneratedCodeAccessor } from "@com.mgmtp.a12.kernel/kernel-md-facade";
import type { OverviewEngineApi } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import { DataRoles } from "@com.mgmtp.a12.widgets/widgets-core";

import { DualPaneSelection, type Relationship } from "../../../../../internal/relationship/index.js";
import type { Items, MultiSelectionItem } from "../../../../../internal/relationship/ui/components/api.js";
import type { DualPaneSelectionProps } from "../../../../../internal/relationship/ui/components/DualPaneSelection.js";
import { TestWrapper } from "../../../../utils/rtl/testWrapper.js";

import { createDocumentModelMock, createOverviewModelMock } from "./componentTestUtils.js";

// testIdAttribute is a global testing-library singleton: with isolate:false (vitest.shared.js),
// test files can share a worker's module registry, so this must be restored or it leaks into
// whichever file runs next in the same worker.
configure({ testIdAttribute: "data-role" });
afterAll(() => configure({ testIdAttribute: "data-testid" }));

const TEST_LABEL = "test dual pane";
const TEST_LOCALIZABLE_KEY_PREFIX = "test-prefix-";
const REMOVE_LINK_ICON_FONT_CHAR = "remove_circle";
const ADDITIONAL_PROPERTIES_ICON_FONT_CHAR = "description";
const FILTER_ICON_FONT_CHAR = "filter_list";

let onAddAssignmentSpy: Mock;
let onRemoveExistingAssignmentSpy: Mock;

beforeAll(() => {
	onAddAssignmentSpy = vi.fn();
	onRemoveExistingAssignmentSpy = vi.fn();
});

describe("com.mgmtp.a12.relationshipengine-core.relationship-engine.DualPaneSelection", () => {
	describe("readonly", () => {
		test("should not trigger adding a link, when clicking on a row in the candidate table", async () => {
			render(
				<TestWrapper>
					<DualPaneSelection {...createTestProps({ readonly: true })} />
				</TestWrapper>
			);

			const overviews = await screen.findAllByTestId("contentbox");
			const candidateOverview = overviews[0];

			const candidateRows = await within(candidateOverview).findAllByTestId("table-body-row");
			const firstCandidateRow = candidateRows[0];

			await userEvent.click(firstCandidateRow);

			expect(onAddAssignmentSpy).not.toHaveBeenCalled();
		});

		test("should not render a row action button to trigger adding a link in the candidate table rows", async () => {
			render(
				<TestWrapper>
					<DualPaneSelection {...createTestProps({ readonly: true })} />
				</TestWrapper>
			);

			const overviews = await screen.findAllByTestId("contentbox");
			const candidateOverview = overviews[0];

			const candidateRows = await within(candidateOverview).findAllByTestId("table-body-row");
			const firstCandidateRow = candidateRows[0];

			const rowActionButtons = within(firstCandidateRow).queryAllByTestId("button");

			expect(rowActionButtons.length).toBe(0);
		});

		test("should not trigger removing a link, when clicking on a row in the link table", async () => {
			render(
				<TestWrapper>
					<DualPaneSelection {...createTestProps({ readonly: true })} />
				</TestWrapper>
			);

			const overviews = await screen.findAllByTestId("contentbox");
			const linkOverview = overviews[1];

			const linkRows = await within(linkOverview).findAllByTestId("table-body-row");
			const firstLinkRow = linkRows[0];

			await userEvent.click(firstLinkRow);

			expect(onRemoveExistingAssignmentSpy).not.toHaveBeenCalled();
		});

		test("should not render a row action button to trigger removing a link in the link table rows", async () => {
			render(
				<TestWrapper>
					<DualPaneSelection {...createTestProps({ readonly: true })} />
				</TestWrapper>
			);

			const overviews = await screen.findAllByTestId("contentbox");
			const linkOverview = overviews[1];

			const linkRows = await within(linkOverview).findAllByTestId("table-body-row");
			const firstLinkRow = linkRows[0];

			const removeLinkButton = within(firstLinkRow).queryAllByText(REMOVE_LINK_ICON_FONT_CHAR);

			expect(removeLinkButton.length).toBe(0);
		});

		test("should render the additional properties button for a link row, when link doc form models are present", async () => {
			render(
				<TestWrapper>
					<DualPaneSelection {...createTestProps({ readonly: true })} />
				</TestWrapper>
			);

			const overviews = await screen.findAllByTestId("contentbox");
			const linkOverview = overviews[1];

			const linkRows = await within(linkOverview).findAllByTestId("table-body-row");
			const firstLinkRow = linkRows[0];

			const additionalPropertiesButton = within(firstLinkRow).queryAllByText(ADDITIONAL_PROPERTIES_ICON_FONT_CHAR);

			expect(additionalPropertiesButton.length).toBe(1);
		});

		test("should render the pagination in the candidates table", async () => {
			render(
				<TestWrapper>
					<DualPaneSelection {...createTestProps({ readonly: true })} />
				</TestWrapper>
			);

			const overviews = await screen.findAllByTestId("contentbox");
			const candidateOverview = overviews[0];

			within(candidateOverview).getByTestId("pagination");
		});

		test("should render the filter button in the candidates table", async () => {
			render(
				<TestWrapper>
					<DualPaneSelection {...createTestProps({ readonly: true })} />
				</TestWrapper>
			);

			const overviews = await screen.findAllByTestId("contentbox");
			const candidateOverview = overviews[0];

			const candidateOverviewSubheading = await within(candidateOverview).findByTestId("contentbox-subheading");

			const filterButton = within(candidateOverviewSubheading).queryAllByText(FILTER_ICON_FONT_CHAR);

			expect(filterButton.length).toBe(1);
		});
	});

	describe("pagination type", () => {
		test("should render the page select in both tables, when no pagination type is set", async () => {
			render(
				<TestWrapper>
					<DualPaneSelection {...createPagedTestProps()} />
				</TestWrapper>
			);

			const paginations = await screen.findAllByTestId(String(DataRoles.Pagination));

			expect(paginations).toHaveLength(2);

			for (const pagination of paginations) {
				expect(within(pagination).getByTestId(String(DataRoles.Select))).toBeInTheDocument();
				expect(within(pagination).queryByTestId(DataRoles.Pagination.PageInput)).not.toBeInTheDocument();
			}
		});

		test("should render the page input in both tables, when the pagination type is 'input'", async () => {
			render(
				<TestWrapper>
					<DualPaneSelection {...createPagedTestProps()} paginationType="input" />
				</TestWrapper>
			);

			const paginations = await screen.findAllByTestId(String(DataRoles.Pagination));

			expect(paginations).toHaveLength(2);

			for (const pagination of paginations) {
				expect(within(pagination).getByTestId(DataRoles.Pagination.PageInput)).toBeInTheDocument();
				expect(within(pagination).queryByTestId(String(DataRoles.Select))).not.toBeInTheDocument();
			}
		});
	});
});

function createPagedTestProps(): DualPaneSelectionProps {
	return {
		...createTestProps({ readonly: false }),
		assignedItemsPagination: { pageCount: 3, pageNumber: 0, pageSize: 1 },
		onAssignedItemsPageChange() {
			/* noop */
		}
	};
}

function createTestProps(params: { readonly: boolean }): DualPaneSelectionProps {
	const { readonly } = params;

	return {
		label: TEST_LABEL,
		readonly: readonly,
		localizableKeyPrefix: TEST_LOCALIZABLE_KEY_PREFIX,
		assignments: createAssignments(),
		assignmentModels: createAssignmentModels(),
		availableItems: createAvailableItems(),
		availableItemModels: createAvailableItemModels(),
		availableItemsFilters: createAvailableItemsFilters(),
		editItemFormModels: createEditItemFormModels(),
		availableItemsPagination: createAvailableItemsPagination(),
		onEditItem() {
			/* noop */
		},
		onCancelEditItemDocument() {
			/* noop */
		},
		onSubmitEditItemDocument() {
			/* noop */
		},
		onAddAssignment() {
			onAddAssignmentSpy();
		},
		onAddExistingAssignment() {
			/* noop */
		},
		onRemoveExistingAssignment() {
			onRemoveExistingAssignmentSpy();
		},
		onAvailableItemsFilterChanged() {
			/* noop */
		},
		onAvailableItemsPageChange() {
			/* noop */
		}
	};
}

function createAvailableItemModels(): Relationship.OverviewModels {
	return {
		loadingState: "loaded",
		overviewModel: createOverviewModelMock("availableItemsOverview"),
		documentModel: createDocumentModelMock(),
		validatorProvider: {} as IGeneratedCodeAccessor
	};
}

function createAssignmentModels(): Relationship.OverviewModels {
	return {
		loadingState: "loaded",
		overviewModel: createOverviewModelMock("assignedItemsOverview"),
		documentModel: createDocumentModelMock(),
		validatorProvider: {} as IGeneratedCodeAccessor
	};
}

function createEditItemFormModels(): Relationship.FormModels {
	return {} as Relationship.FormModels;
}

function createAssignments(): Items<MultiSelectionItem[]> {
	return {
		loadingState: "loaded",
		data: [createMultiSelectionItem("item1"), createMultiSelectionItem("item2")]
	};
}

function createAvailableItems(): Items<MultiSelectionItem[]> {
	return {
		loadingState: "loaded",
		data: [createMultiSelectionItem("item3"), createMultiSelectionItem("item4")]
	};
}

function createAvailableItemsFilters(): OverviewEngineApi.FilterMap {
	return {} as OverviewEngineApi.FilterMap;
}

function createMultiSelectionItem(id: string): MultiSelectionItem {
	return { documentJson: { id, modelId: "test-model-id" }, selectionAllowed: true, reassigned: false, visible: true };
}

function createAvailableItemsPagination(): OverviewEngineApi.Pagination {
	return { pageCount: 2, pageNumber: 0, pageSize: 1 };
}
