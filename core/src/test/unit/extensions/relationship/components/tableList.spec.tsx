// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { render, screen, within, configure, fireEvent } from "@testing-library/react";
import { vi, test, expect, describe, afterAll, beforeAll, type Mock } from "vitest";

import type { IGeneratedCodeAccessor } from "@com.mgmtp.a12.kernel/kernel-md-facade";
import type { OverviewEngineApi } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import { DataRoles } from "@com.mgmtp.a12.widgets/widgets-core";

import type { Relationship } from "../../../../../internal/relationship/index.js";
import type { Items, ListItem, MultiSelectionItem } from "../../../../../internal/relationship/ui/components/api.js";
import {
	LinkTableTemplate,
	type TableListProps
} from "../../../../../internal/relationship/ui/components/TableList.js";
import { TestWrapper } from "../../../../utils/rtl/testWrapper.js";

import { createDocumentModelMock, createOverviewModelMock } from "./componentTestUtils.js";

// testIdAttribute is a global testing-library singleton: with isolate:false (vitest.shared.js),
// test files can share a worker's module registry, so this must be restored or it leaks into
// whichever file runs next in the same worker.
configure({ testIdAttribute: "data-role" });
afterAll(() => configure({ testIdAttribute: "data-testid" }));

let onItemClickSpy: Mock;

beforeAll(() => {
	onItemClickSpy = vi.fn();
});

const TEST_LABEL = "test dual pane";
const TEST_ADD_LABEL = "add";
const TEST_EDIT_LABEL = "edit";
const TEST_LOCALIZABLE_KEY_PREFIX = "test-prefix-";
const EDIT_COMPONENT_TEXT_CONTENT = "edit component";

describe("com.mgmtp.a12.relationshipengine-core.relationship-engine.TableList", () => {
	describe("readonly", () => {
		test("should not render an edit button in the footer", () => {
			render(
				<TestWrapper>
					<LinkTableTemplate {...createTestProps({ readonly: true })} />
				</TestWrapper>
			);
			const editButtons = screen.queryAllByText(TEST_EDIT_LABEL);

			expect(editButtons.length).toBe(0);
		});

		test("should still render a pagination in the footer", async () => {
			render(
				<TestWrapper>
					<LinkTableTemplate {...createTestProps({ readonly: true })} />
				</TestWrapper>
			);
			const pagination = await screen.findAllByTestId("pagination");

			expect(pagination.length).toBe(1);
		});

		describe("prop 'rowsReadonlyInteractive' is true", () => {
			test("should render the table list rows as interactive", async () => {
				render(
					<TestWrapper>
						<LinkTableTemplate {...createTestProps({ readonly: true, rowsReadonlyInteractive: true })} />
					</TestWrapper>
				);

				const tableRows = await screen.findAllByTestId("table-body-row");
				const firstRow = tableRows[0];

				expect(firstRow).toHaveAttribute("tabindex", "0");
			});
		});

		describe("prop 'rowsReadonlyInteractive' is false", () => {
			test("should render the table list rows as non-interactive", async () => {
				render(
					<TestWrapper>
						<LinkTableTemplate {...createTestProps({ readonly: true, rowsReadonlyInteractive: false })} />
					</TestWrapper>
				);

				const tableRows = await screen.findAllByTestId("table-body-row");
				const firstRow = tableRows[0];

				expect(firstRow).toHaveAttribute("tabindex", "-1");
			});
		});
	});

	describe("dialog width", () => {
		test("falls back to editDialogWidth as maxWidth when editDialogMaxWidth is absent", async () => {
			render(
				<TestWrapper>
					<LinkTableTemplate {...createTestProps({ readonly: false })} editDialogWidth="900px" />
				</TestWrapper>
			);

			fireEvent.click(screen.getByText(TEST_EDIT_LABEL));

			const container = await screen.findByTestId("modal-overlay-content");

			expect(container.style.maxWidth).toBe("900px");
			expect(container.style.width).toBe("900px");
		});

		test("uses editDialogMaxWidth when both are provided", async () => {
			render(
				<TestWrapper>
					<LinkTableTemplate
						{...createTestProps({ readonly: false })}
						editDialogWidth="900px"
						editDialogMaxWidth="1000px"
					/>
				</TestWrapper>
			);

			fireEvent.click(screen.getByText(TEST_EDIT_LABEL));

			const container = await screen.findByTestId("modal-overlay-content");

			expect(container.style.maxWidth).toBe("1000px");
			expect(container.style.width).toBe("900px");
		});

		test("leaves maxWidth undefined when neither prop is provided", async () => {
			render(
				<TestWrapper>
					<LinkTableTemplate {...createTestProps({ readonly: false })} />
				</TestWrapper>
			);

			fireEvent.click(screen.getByText(TEST_EDIT_LABEL));

			const container = await screen.findByTestId("modal-overlay-content");

			expect(container.style.maxWidth).toBe("");
		});
	});

	describe("pagination type", () => {
		test("should render the page select, when no pagination type is set", async () => {
			render(
				<TestWrapper>
					<LinkTableTemplate {...createTestProps({ readonly: false })} />
				</TestWrapper>
			);

			const pagination = await screen.findByTestId(String(DataRoles.Pagination));

			expect(within(pagination).getByTestId(String(DataRoles.Select))).toBeInTheDocument();
			expect(within(pagination).queryByTestId(DataRoles.Pagination.PageInput)).not.toBeInTheDocument();
		});

		test("should render the page input, when the pagination type is 'input'", async () => {
			render(
				<TestWrapper>
					<LinkTableTemplate {...createTestProps({ readonly: false })} paginationType="input" />
				</TestWrapper>
			);

			const pagination = await screen.findByTestId(String(DataRoles.Pagination));

			expect(within(pagination).getByTestId(DataRoles.Pagination.PageInput)).toBeInTheDocument();
			expect(within(pagination).queryByTestId(String(DataRoles.Select))).not.toBeInTheDocument();
		});
	});
});

function createTestProps(params: { readonly: boolean; rowsReadonlyInteractive?: boolean }): TableListProps {
	const { readonly } = params;

	return {
		label: TEST_LABEL,
		readonly,
		localizableKeyPrefix: TEST_LOCALIZABLE_KEY_PREFIX,
		items: createItems(),
		itemModels: createItemModels(),
		addLabel: TEST_ADD_LABEL,
		editLabel: TEST_EDIT_LABEL,
		rowsReadonlyInteractive: params.rowsReadonlyInteractive ?? false,
		pagination: createPagination(),
		editComponent: TestEditComponent,
		editComponentProps: {},
		onItemClick() {
			onItemClickSpy();
		},
		onAddItem() {
			/* noop */
		},
		onPageChange() {
			/* noop */
		}
	};
}

function createItemModels(): Relationship.OverviewModels {
	return {
		loadingState: "loaded",
		overviewModel: createOverviewModelMock("assignedItemsOverview"),
		documentModel: createDocumentModelMock(),
		validatorProvider: {} as IGeneratedCodeAccessor
	};
}

function createItems(): Items<ListItem[]> {
	return {
		loadingState: "loaded",
		data: [createMultiSelectionItem("item1"), createMultiSelectionItem("item2")]
	};
}

function createMultiSelectionItem(id: string): MultiSelectionItem {
	return { documentJson: { id, modelId: "test-model-id" }, selectionAllowed: true, reassigned: false, visible: true };
}

function createPagination(): OverviewEngineApi.Pagination {
	return { pageCount: 2, pageNumber: 0, pageSize: 1 };
}

function TestEditComponent(): React.ReactNode {
	return <p>{EDIT_COMPONENT_TEXT_CONTENT}</p>;
}
