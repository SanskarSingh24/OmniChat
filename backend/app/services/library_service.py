"""Service layer for Saved Prompts and Custom Assistants."""

from fastapi import HTTPException, status

from app.auth.jwt import AuthenticatedUser
from app.repositories.library_repository import LibraryRepository
from app.schemas.library import (
    CustomAssistantCreateRequest,
    CustomAssistantResponse,
    CustomAssistantUpdateRequest,
    SavedPromptCreateRequest,
    SavedPromptResponse,
    SavedPromptUpdateRequest,
)


class LibraryService:
    """Orchestrates CRUD for user Saved Prompts and Custom Assistants."""

    def __init__(self, repository: LibraryRepository | None = None) -> None:
        self._repo = repository or LibraryRepository()

    @staticmethod
    def _not_found(code: str, message: str) -> HTTPException:
        return HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": {"code": code, "message": message}},
        )

    # ------------------------------------------------------------------
    # Saved Prompts
    # ------------------------------------------------------------------

    async def list_prompts(
        self, user: AuthenticatedUser
    ) -> list[SavedPromptResponse]:
        rows = await self._repo.list_prompts(user.id, user.access_token)
        return [SavedPromptResponse.model_validate(r) for r in rows]

    async def create_prompt(
        self, user: AuthenticatedUser, request: SavedPromptCreateRequest
    ) -> SavedPromptResponse:
        row = await self._repo.create_prompt(
            user.id, user.access_token, request.model_dump()
        )
        if not row:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail={
                    "error": {
                        "code": "prompt_create_failed",
                        "message": "Failed to save prompt.",
                    }
                },
            )
        return SavedPromptResponse.model_validate(row)

    async def update_prompt(
        self,
        user: AuthenticatedUser,
        prompt_id: str,
        request: SavedPromptUpdateRequest,
    ) -> SavedPromptResponse:
        updates = request.model_dump(exclude_unset=True)
        for required_field in ("title", "content"):
            if required_field in updates and updates[required_field] is None:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail={
                        "error": {
                            "code": "invalid_prompt_payload",
                            "message": f"Field '{required_field}' cannot be null.",
                        }
                    },
                )
        row = await self._repo.update_prompt(
            prompt_id, user.access_token, updates
        )
        if not row:
            raise self._not_found("prompt_not_found", "Saved prompt not found.")
        return SavedPromptResponse.model_validate(row)

    async def delete_prompt(
        self, user: AuthenticatedUser, prompt_id: str
    ) -> None:
        deleted = await self._repo.delete_prompt(prompt_id, user.access_token)
        if not deleted:
            raise self._not_found("prompt_not_found", "Saved prompt not found.")

    # ------------------------------------------------------------------
    # Custom Assistants
    # ------------------------------------------------------------------

    async def list_assistants(
        self, user: AuthenticatedUser
    ) -> list[CustomAssistantResponse]:
        rows = await self._repo.list_assistants(user.id, user.access_token)
        return [CustomAssistantResponse.model_validate(r) for r in rows]

    async def create_assistant(
        self, user: AuthenticatedUser, request: CustomAssistantCreateRequest
    ) -> CustomAssistantResponse:
        row = await self._repo.create_assistant(
            user.id, user.access_token, request.model_dump()
        )
        if not row:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail={
                    "error": {
                        "code": "assistant_create_failed",
                        "message": "Failed to create custom assistant.",
                    }
                },
            )
        return CustomAssistantResponse.model_validate(row)

    async def update_assistant(
        self,
        user: AuthenticatedUser,
        assistant_id: str,
        request: CustomAssistantUpdateRequest,
    ) -> CustomAssistantResponse:
        updates = request.model_dump(exclude_unset=True)
        for required_field in ("name", "system_prompt"):
            if required_field in updates and updates[required_field] is None:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail={
                        "error": {
                            "code": "invalid_assistant_payload",
                            "message": f"Field '{required_field}' cannot be null.",
                        }
                    },
                )
        row = await self._repo.update_assistant(
            assistant_id, user.access_token, updates
        )
        if not row:
            raise self._not_found(
                "assistant_not_found", "Custom assistant not found."
            )
        return CustomAssistantResponse.model_validate(row)

    async def delete_assistant(
        self, user: AuthenticatedUser, assistant_id: str
    ) -> None:
        deleted = await self._repo.delete_assistant(
            assistant_id, user.access_token
        )
        if not deleted:
            raise self._not_found(
                "assistant_not_found", "Custom assistant not found."
            )
