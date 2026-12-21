// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { configure, render, screen } from "@testing-library/react";
import { describe, test, expect, vi, beforeAll, type Mock } from "vitest";

import { type IGeneratedCodeAccessor } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";
import { type OverviewEngineApi } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import { type Relationship } from "../../../../../internal/relationship/index.js";
import {
	type Items,
	type ListItem,
	type MultiSelectionItem
} from "../../../../../internal/relationship/ui/components/api.js";
import {
	LinkTableTemplate,
	type TableListProps
} from "../../../../../internal/relationship/ui/components/TableList.js";
import { TestWrapper } from "../../../../utils/rtl/testWrapper.js";

import { createDocumentModelMock, createOverviewModelMock } from "./componentTestUtils.js";

configure({ testIdAttribute: "data-role" });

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

			expect(editButtons.length).to.equal(0);
		});

		test("should still render a pagination in the footer", async () => {
			render(
				<TestWrapper>
					<LinkTableTemplate {...createTestProps({ readonly: true })} />
				</TestWrapper>
			);
			const pagination = await screen.findAllByTestId("pagination");

			expect(pagination.length).to.equal(1);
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
	return { documentJson: { id }, selectionAllowed: true, reassigned: false, visible: true };
}

function createPagination(): OverviewEngineApi.Pagination {
	return { pageCount: 2, pageNumber: 0, pageSize: 1 };
}

function TestEditComponent(): React.ReactNode {
	return <p>{EDIT_COMPONENT_TEXT_CONTENT}</p>;
}
