import { apiClient } from './apiClient';
import type {
  CreateProjectPayload,
  ProjectItem,
  ProjectUserRolesResponse,
  ProjectUsersDetailResponse,
} from '@/types';

export const projectService = {
  async getMyProjects(): Promise<ProjectItem[]> {
    const { data } = await apiClient.get<ProjectItem[]>('/projects/');
    return data;
  },

  async getUserProjects(userId: string): Promise<ProjectItem[]> {
    const { data } = await apiClient.get<ProjectItem[]>(`/users/${userId}/projects/`);
    return data;
  },

  async getProjectUserRoles(params?: {
    project_search?: string;
    user_search?: string;
    page?: number;
    page_size?: number;
  }): Promise<ProjectUserRolesResponse> {
    const { data } = await apiClient.get<ProjectUserRolesResponse>('/project-user-roles/', {
      params,
    });
    return data;
  },

  async getProjectUsersDetail(
    projectId: string,
    params?: { user_search?: string; page?: number; page_size?: number },
  ): Promise<ProjectUsersDetailResponse> {
    const { data } = await apiClient.get<ProjectUsersDetailResponse>(
      `/project-user-roles/${projectId}/`,
      { params },
    );
    return data;
  },

  async createProject(payload: CreateProjectPayload) {
    const { data } = await apiClient.post('/projects/', payload);
    return data;
  },

  async assignUserToProject(
    projectId: string,
    userId: string,
    role: 'owner' | 'collaborator' = 'collaborator',
  ) {
    const { data } = await apiClient.post('/user-projects/', {
      project: projectId,
      user: userId,
      role,
    });
    return data;
  },

  async removeAssignment(userProjectId: string): Promise<void> {
    await apiClient.delete(`/user-projects/${userProjectId}/`);
  },
};
